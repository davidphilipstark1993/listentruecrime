import type Stripe from 'stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAdmin } from '@/lib/email/adminNotify'
import { sendPromotionBookingConfirmation } from '@/lib/email/promotion-booking'
import { BASE } from '@/lib/seo/config'
import { getPromotionPackage } from './packages'
import { isPromotionSession } from './checkout'
import { ukToday } from './campaigns'

// Stripe events for self-serve promotion bookings. Every handler is
// idempotent: Stripe redelivers, and each update only applies when the row is
// still in the state it expects, so emails go out once.

const idOf = (v: string | { id: string } | null | undefined) => (typeof v === 'string' ? v : v?.id ?? null)
const gbp = (pence: number | null | undefined) => (pence == null ? '?' : `£${(pence / 100).toFixed(2)}`)
const adminLink = (id: string) => `${BASE}/admin/campaigns/${id}`

/** checkout.session.completed / async_payment_succeeded */
export async function handlePromotionCheckoutPaid(session: Stripe.Checkout.Session): Promise<'ignored' | 'not_paid' | 'duplicate' | 'booked'> {
  if (!isPromotionSession(session)) return 'ignored'
  if (session.payment_status !== 'paid') return 'not_paid' // async methods confirm later

  const campaignId = session.metadata!.campaign_id
  const subscriptionId = idOf(session.subscription as string | Stripe.Subscription | null)
  const paymentIntentId = idOf(session.payment_intent as string | Stripe.PaymentIntent | null)
  const reference = subscriptionId ?? paymentIntentId ?? session.id
  const db = createAdminClient()

  const { data: current, error: readError } = await db.from('promotion_campaigns').select('id, package, agreed_price_pence').eq('id', campaignId).maybeSingle()
  if (readError) throw new Error(`campaign lookup failed: ${readError.message}`) // Stripe retries; never mistake an outage for a missing booking
  if (!current) {
    await notifyAdmin('Promotion payment for an unknown booking',
      `Stripe Checkout ${session.id} was paid (${gbp(session.amount_total)}) but campaign ${campaignId} does not exist. Reconcile or refund in Stripe.`)
    return 'booked'
  }

  const monthly = current.package === 'featured'
  const { data: updated, error: updateError } = await db
    .from('promotion_campaigns')
    .update({
      status: 'booked',
      payment_status: 'paid',
      payment_reference: reference,
      stripe_checkout_session_id: session.id,
      ...(subscriptionId ? { stripe_subscription_id: subscriptionId } : {}),
      // Subscribing to a monthly plan is the buyer's consent to renew.
      ...(monthly ? { renewal_consent: 'given', renewal_consent_on: ukToday() } : {}),
    })
    .eq('id', campaignId)
    .in('payment_status', ['pending', 'none', 'failed'])
    .select('id, name, enquiry_id, package, requested_start_on, agreed_price_pence')
  if (updateError) throw new Error(`campaign update failed: ${updateError.message}`)
  if (!updated?.length) return 'duplicate'
  const campaign = updated[0]

  const { data: enquiry } = await db.from('podcast_promotion_enquiries')
    .update({ status: 'won' }).eq('id', campaign.enquiry_id).select('name, email').maybeSingle()

  const pkg = getPromotionPackage(campaign.package)
  const email = session.customer_details?.email ?? session.customer_email ?? enquiry?.email ?? null
  const amountOk = session.amount_total === campaign.agreed_price_pence && session.currency === 'gbp'

  await Promise.all([
    notifyAdmin(`Promotion booked and paid: ${pkg?.name ?? campaign.package} for ${campaign.name}`, [
      `${campaign.name} paid ${gbp(session.amount_total)} for ${pkg?.name ?? campaign.package}${monthly ? ' (monthly subscription)' : ''}.`,
      ...(amountOk ? [] : [`WARNING: expected ${gbp(campaign.agreed_price_pence)} GBP, Stripe reports ${gbp(session.amount_total)} ${session.currency}.`]),
      `Contact: ${enquiry?.name ?? '?'} <${email ?? '?'}>`,
      `Preferred start: ${campaign.requested_start_on ?? 'not given'}`,
      `Stripe reference: ${reference}`,
      '',
      'Next: check suitability, link the podcast listing, agree dates and set the campaign to Agreed/Active.',
      adminLink(campaign.id),
    ].join('\n')),
    email && pkg
      ? sendPromotionBookingConfirmation({
          to: email, contactName: enquiry?.name ?? null, podcastName: campaign.name, pkg, requestedStart: campaign.requested_start_on,
          // Intro bookings are recorded with the intro price as the first payment (lib/promotion/intro.ts).
          priceLabel: pkg.intro && campaign.agreed_price_pence === pkg.intro.pricePence ? `${pkg.intro.price} for the first month, then ${pkg.price}` : undefined,
        })
      : Promise.resolve(false),
  ])
  return 'booked'
}

/** checkout.session.expired: the buyer never paid. */
export async function handlePromotionCheckoutExpired(session: Stripe.Checkout.Session): Promise<void> {
  if (!isPromotionSession(session)) return
  await createAdminClient().from('promotion_campaigns')
    .update({ status: 'cancelled', payment_status: 'none' })
    .eq('id', session.metadata!.campaign_id).eq('payment_status', 'pending')
}

async function campaignForSubscription(subscriptionId: string | null, metadataCampaignId?: string | null) {
  const db = createAdminClient()
  if (subscriptionId) {
    const { data } = await db.from('promotion_campaigns').select('id, name, payment_status').eq('stripe_subscription_id', subscriptionId).maybeSingle()
    if (data) return data
  }
  if (metadataCampaignId) {
    const { data } = await db.from('promotion_campaigns').select('id, name, payment_status').eq('id', metadataCampaignId).maybeSingle()
    return data
  }
  return null
}

/** customer.subscription.deleted: Featured stops renewing. */
export async function handlePromotionSubscriptionDeleted(sub: Stripe.Subscription): Promise<void> {
  if (sub.metadata?.kind !== 'promotion') return
  const campaign = await campaignForSubscription(sub.id, sub.metadata?.campaign_id)
  if (!campaign || campaign.payment_status === 'cancelled') return
  await createAdminClient().from('promotion_campaigns').update({ payment_status: 'cancelled' }).eq('id', campaign.id)
  await notifyAdmin(`Featured subscription ended: ${campaign.name}`,
    `The monthly subscription ${sub.id} for ${campaign.name} has ended in Stripe. Stop or complete the campaign once the paid period is over.\n\n${adminLink(campaign.id)}`)
}

/** The subscription an invoice belongs to, in both old and new Stripe API shapes. */
export function invoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  const legacy = (invoice as unknown as { subscription?: string | { id: string } | null }).subscription
  const modern = (invoice as unknown as { parent?: { subscription_details?: { subscription?: string | { id: string } | null } | null } | null })
    .parent?.subscription_details?.subscription
  return idOf(legacy ?? modern ?? null)
}

function invoiceCampaignId(invoice: Stripe.Invoice): string | null {
  const md = (invoice as unknown as { parent?: { subscription_details?: { metadata?: Record<string, string> | null } | null } | null })
    .parent?.subscription_details?.metadata
  return md?.kind === 'promotion' ? md.campaign_id ?? null : null
}

/** invoice.payment_failed: a Featured renewal could not be charged. */
export async function handlePromotionInvoiceFailed(invoice: Stripe.Invoice): Promise<void> {
  const campaign = await campaignForSubscription(invoiceSubscriptionId(invoice), invoiceCampaignId(invoice))
  if (!campaign || campaign.payment_status === 'failed') return
  await createAdminClient().from('promotion_campaigns').update({ payment_status: 'failed' }).eq('id', campaign.id)
  await notifyAdmin(`Promotion payment failed: ${campaign.name}`,
    `Stripe could not collect ${gbp(invoice.amount_due)} for ${campaign.name} (invoice ${invoice.id}). Stripe will retry under its own settings; pause the campaign if it stays unpaid.\n\n${adminLink(campaign.id)}`)
}

/** invoice.paid: a renewal that had failed has now been collected. */
export async function handlePromotionInvoicePaid(invoice: Stripe.Invoice): Promise<void> {
  const campaign = await campaignForSubscription(invoiceSubscriptionId(invoice), invoiceCampaignId(invoice))
  if (!campaign || campaign.payment_status !== 'failed') return
  await createAdminClient().from('promotion_campaigns').update({ payment_status: 'paid' }).eq('id', campaign.id).eq('payment_status', 'failed')
  await notifyAdmin(`Promotion payment recovered: ${campaign.name}`, `Invoice ${invoice.id} (${gbp(invoice.amount_paid)}) is now paid.\n\n${adminLink(campaign.id)}`)
}
