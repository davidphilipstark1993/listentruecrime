import type Stripe from 'stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAdmin } from '@/lib/email/adminNotify'
import { sendPromotionBookingConfirmation, sendPromotionCancelled, sendPromotionPaymentFailed } from '@/lib/email/promotion-booking'
import { BASE } from '@/lib/seo/config'
import { getStripe } from '@/lib/shop/stripe'
import { campaignPackage, getPromotionPackage } from './packages'
import { isPromotionSession } from './checkout'
import { formatDay, ukToday } from './campaigns'
import { campaignPayments, monthsPaid, netPence, recordPayment, syncPaidPeriod } from './ledger'

// Stripe events for promotion campaigns, whoever delivers them: either webhook
// (see ./webhook.ts) or the daily reconciliation. Every handler can safely run
// twice. The ledger is keyed on Stripe's own ids, and each update only applies
// while the row is still in the state it expects, so emails go out once.

const idOf = (v: string | { id: string } | null | undefined) => (typeof v === 'string' ? v : v?.id ?? null)
const gbp = (pence: number | null | undefined) => (pence == null ? '?' : `£${(pence / 100).toFixed(2)}`)
const adminLink = (id: string) => `${BASE}/admin/campaigns/${id}`
export const advertiserLink = (token: string) => `${BASE}/advertiser/${token}`
const iso = (seconds: number) => new Date(seconds * 1000).toISOString()

function check(error: { message: string } | null, what: string) {
  if (error) throw new Error(`${what}: ${error.message}`) // Stripe retries
}

const CAMPAIGN = 'id, name, package, status, payment_status, agreed_price_pence, requested_start_on, enquiry_id, stripe_subscription_id, stripe_payment_intent_id, starts_on, ends_on, accepted_on, advertiser_token, cancel_at_period_end, cancelled_on'

async function campaignBy(column: 'id' | 'stripe_subscription_id', value: string | null | undefined) {
  if (!value) return null
  const { data, error } = await createAdminClient().from('promotion_campaigns').select(CAMPAIGN).eq(column, value).maybeSingle()
  check(error, 'campaign lookup failed')
  return data as any
}

async function contactOf(enquiryId: string): Promise<{ name: string | null; email: string | null }> {
  const { data } = await createAdminClient().from('podcast_promotion_enquiries').select('name, email').eq('id', enquiryId).maybeSingle()
  return { name: data?.name ?? null, email: data?.email ?? null }
}

/** checkout.session.completed / async_payment_succeeded */
export async function handlePromotionCheckoutPaid(session: Stripe.Checkout.Session): Promise<'ignored' | 'not_paid' | 'duplicate' | 'mismatch' | 'booked'> {
  if (!isPromotionSession(session)) return 'ignored'
  if (session.payment_status !== 'paid') return 'not_paid' // async methods confirm later

  const campaignId = session.metadata!.campaign_id
  const subscriptionId = idOf(session.subscription as string | Stripe.Subscription | null)
  const paymentIntentId = idOf(session.payment_intent as string | Stripe.PaymentIntent | null)
  const reference = subscriptionId ?? paymentIntentId ?? session.id
  const db = createAdminClient()

  const current = await campaignBy('id', campaignId)
  if (!current) {
    await notifyAdmin('Promotion payment for an unknown booking',
      `Stripe Checkout ${session.id} was paid (${gbp(session.amount_total)}) but campaign ${campaignId} does not exist. Reconcile or refund in Stripe.`)
    return 'booked'
  }
  if (!['pending', 'none', 'failed'].includes(current.payment_status)) {
    // Already booked. A different payment for the same campaign is a double charge.
    const known = [current.stripe_subscription_id, current.stripe_payment_intent_id]
    if (!known.includes(reference)) {
      await notifyAdmin(`Possible double payment: ${current.name}`,
        `Stripe took a second payment (${gbp(session.amount_total)}, ${reference}) for a campaign that is already booked. Check it and refund one of them in Stripe.\n\n${adminLink(campaignId)}`)
    }
    return 'duplicate'
  }

  const pkg = campaignPackage(current.package)
  const monthly = pkg?.billing === 'monthly'
  if (session.amount_total !== current.agreed_price_pence || session.currency !== 'gbp') {
    // Money moved but isn't what was agreed, so the booking stays unpaid until someone looks.
    await notifyAdmin(`Payment does not match the booking: ${current.name}`,
      `Expected ${gbp(current.agreed_price_pence)} GBP, but Stripe took ${gbp(session.amount_total)} ${session.currency} (${reference}). The campaign has NOT been booked. Refund it, or correct the campaign, in Stripe and the admin.\n\n${adminLink(campaignId)}`)
    return 'mismatch'
  }

  // One-off payments enter the ledger here; subscriptions through their invoice (below).
  if (!monthly) {
    await recordPayment(db, {
      campaign_id: campaignId, external_id: paymentIntentId ?? session.id, source: 'stripe', kind: 'payment', billing: 'one_off',
      product: current.package, amount_pence: session.amount_total!, currency: 'gbp',
      occurred_at: session.created ? iso(session.created) : new Date().toISOString(),
      livemode: Boolean(session.livemode), payment_intent_id: paymentIntentId,
    })
  }

  const { data: updated, error } = await db
    .from('promotion_campaigns')
    .update({
      status: 'booked',
      payment_status: 'paid',
      payment_reference: reference,
      stripe_checkout_session_id: session.id,
      stripe_customer_id: idOf(session.customer as string | Stripe.Customer | null),
      accepted_on: current.accepted_on ?? ukToday(), // paying is acceptance
      ...(paymentIntentId ? { stripe_payment_intent_id: paymentIntentId } : {}),
      ...(subscriptionId ? { stripe_subscription_id: subscriptionId } : {}),
      // Subscribing to a monthly plan is the buyer's consent to renew.
      ...(monthly ? { renewal_consent: 'given', renewal_consent_on: ukToday(), subscription_started_on: ukToday(), monthly_price_pence: session.amount_total } : {}),
    })
    .eq('id', campaignId)
    .in('payment_status', ['pending', 'none', 'failed'])
    .select(CAMPAIGN)
  check(error, 'campaign update failed')
  if (!updated?.length) return 'duplicate'
  const campaign = updated[0] as any

  // The first invoice, in case its own event is late or never arrives
  const invoiceId = idOf(session.invoice as string | Stripe.Invoice | null)
  if (monthly && invoiceId) {
    try {
      await handlePromotionInvoicePaid(await getStripe().invoices.retrieve(invoiceId))
    } catch (err) {
      console.error('First invoice not recorded yet; invoice.paid or the daily check will do it:', err instanceof Error ? err.message : err)
    }
  }

  const { data: enquiry } = await db.from('podcast_promotion_enquiries')
    .update({ status: 'won' }).eq('id', campaign.enquiry_id).select('name, email').maybeSingle()
  await db.from('sales_prospects').update({ stage: 'won', campaign_id: campaignId, next_follow_up_on: null }).eq('enquiry_id', campaign.enquiry_id)

  const listed = getPromotionPackage(campaign.package)
  const introPrice = listed?.intro && campaign.agreed_price_pence === listed.intro.pricePence
  const priceLabel = introPrice ? `${listed!.intro!.price} for the first month, then ${listed!.price}` : listed?.price ?? `${gbp(campaign.agreed_price_pence)} / month`
  const email = session.customer_details?.email ?? session.customer_email ?? enquiry?.email ?? null

  await Promise.all([
    notifyAdmin(`Promotion booked and paid: ${pkg?.name ?? campaign.package} for ${campaign.name}`, [
      `${campaign.name} paid ${gbp(session.amount_total)} for ${pkg?.name ?? campaign.package}${monthly ? ' (monthly subscription)' : ''}.`,
      `Contact: ${enquiry?.name ?? '?'} <${email ?? '?'}>`,
      `Preferred start: ${campaign.requested_start_on ?? 'not given'}`,
      `Stripe reference: ${reference}`,
      '',
      'Next: check the podcast is suitable and listed, then press "Launch" on the campaign page.',
      adminLink(campaign.id),
    ].join('\n')),
    email && pkg
      ? sendPromotionBookingConfirmation({
          to: email, contactName: enquiry?.name ?? null, podcastName: campaign.name, packageName: pkg.name, monthly: Boolean(monthly), priceLabel,
          requestedStart: campaign.requested_start_on, manageUrl: advertiserLink(campaign.advertiser_token),
        })
      : Promise.resolve(false),
  ])
  return 'booked'
}

/** checkout.session.expired: the buyer never paid. */
export async function handlePromotionCheckoutExpired(session: Stripe.Checkout.Session): Promise<void> {
  if (!isPromotionSession(session)) return
  // An offer keeps its private pay link, so it goes back to waiting; a self-serve attempt is over.
  const offer = session.metadata?.from_offer === 'true'
  const { error } = await createAdminClient().from('promotion_campaigns')
    .update({ status: offer ? 'offer_sent' : 'cancelled', payment_status: 'none' })
    .eq('id', session.metadata!.campaign_id).eq('payment_status', 'pending').eq('stripe_checkout_session_id', session.id)
  check(error, 'campaign update failed')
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

const campaignForInvoice = async (invoice: Stripe.Invoice) =>
  (await campaignBy('stripe_subscription_id', invoiceSubscriptionId(invoice))) ?? (await campaignBy('id', invoiceCampaignId(invoice)))

/** The payment behind an invoice, needed to match a later refund. Best effort: null if Stripe won't say. */
async function invoicePaymentIntent(invoice: Stripe.Invoice): Promise<string | null> {
  const legacy = idOf((invoice as unknown as { payment_intent?: string | { id: string } | null }).payment_intent)
  if (legacy) return legacy
  try {
    const { data } = await getStripe().invoicePayments.list({ invoice: invoice.id!, limit: 10 })
    return idOf(data.find(p => p.status === 'paid')?.payment?.payment_intent as string | { id: string } | undefined)
  } catch (err) {
    console.error('Could not read the payment for an invoice:', err instanceof Error ? err.message : err)
    return null
  }
}

/** invoice.paid: the first month and every renewal. This is what earns a monthly campaign its next month. */
export async function handlePromotionInvoicePaid(invoice: Stripe.Invoice): Promise<'ignored' | 'duplicate' | 'recorded'> {
  const campaign = await campaignForInvoice(invoice)
  if (!campaign) return 'ignored'
  const db = createAdminClient()
  const periodEnd = Math.max(0, ...(invoice.lines?.data ?? []).map(l => l.period?.end ?? 0))
  const isNew = invoice.amount_paid > 0 && await recordPayment(db, {
    campaign_id: campaign.id, external_id: invoice.id!, source: 'stripe', kind: 'payment', billing: 'recurring', product: campaign.package,
    amount_pence: invoice.amount_paid, currency: invoice.currency, livemode: Boolean(invoice.livemode),
    occurred_at: iso(invoice.status_transitions?.paid_at ?? invoice.created ?? Math.floor(Date.now() / 1000)),
    payment_intent_id: await invoicePaymentIntent(invoice),
  })
  if (isNew) {
    const { error } = await db.from('promotion_campaigns').update({
      monthly_price_pence: invoice.amount_paid,
      ...(periodEnd ? { current_period_end: iso(periodEnd) } : {}),
      ...(campaign.payment_status === 'failed' ? { payment_status: 'paid' } : {}),
    }).eq('id', campaign.id)
    check(error, 'campaign update failed')
  }
  await syncPaidPeriod(db, campaign.id) // also on a repeat, in case the first attempt stopped here
  if (isNew && campaign.payment_status === 'failed') {
    await notifyAdmin(`Promotion payment recovered: ${campaign.name}`, `Invoice ${invoice.id} (${gbp(invoice.amount_paid)}) is now paid.\n\n${adminLink(campaign.id)}`)
  }
  return isNew ? 'recorded' : 'duplicate'
}

/** invoice.payment_failed: a renewal could not be charged. What is already paid for keeps running. */
export async function handlePromotionInvoiceFailed(invoice: Stripe.Invoice): Promise<void> {
  const campaign = await campaignForInvoice(invoice)
  // 'pending' is a first payment still being attempted on Stripe's own page
  if (!campaign || campaign.payment_status !== 'paid') return
  const { data, error } = await createAdminClient().from('promotion_campaigns')
    .update({ payment_status: 'failed' }).eq('id', campaign.id).eq('payment_status', 'paid').select('id')
  check(error, 'campaign update failed')
  if (!data?.length) return
  const contact = await contactOf(campaign.enquiry_id)
  await Promise.all([
    notifyAdmin(`Promotion payment failed: ${campaign.name}`,
      `Stripe could not collect ${gbp(invoice.amount_due)} for ${campaign.name} (invoice ${invoice.id}). Stripe retries under its own settings. The promotion stops by itself on ${formatDay(campaign.ends_on)} unless it is paid.\n\n${adminLink(campaign.id)}`),
    contact.email
      ? sendPromotionPaymentFailed({ to: contact.email, contactName: contact.name, podcastName: campaign.name, amount: gbp(invoice.amount_due), manageUrl: advertiserLink(campaign.advertiser_token) })
      : Promise.resolve(false),
  ])
}

/** customer.subscription.updated: records a cancellation booked for the end of the period, or its reversal. */
export async function handlePromotionSubscriptionUpdated(sub: Stripe.Subscription): Promise<void> {
  if (sub.metadata?.kind !== 'promotion') return
  const campaign = (await campaignBy('stripe_subscription_id', sub.id)) ?? (await campaignBy('id', sub.metadata.campaign_id))
  if (!campaign) return
  const ending = Boolean(sub.cancel_at_period_end || sub.cancel_at)
  if (ending === Boolean(campaign.cancel_at_period_end)) return
  const { error } = await createAdminClient().from('promotion_campaigns').update({ cancel_at_period_end: ending }).eq('id', campaign.id)
  check(error, 'campaign update failed')
  await notifyAdmin(ending ? `Cancellation booked: ${campaign.name}` : `Cancellation withdrawn: ${campaign.name}`,
    ending
      ? `${campaign.name} will not renew. The promotion keeps running for the time already paid for.\n\n${adminLink(campaign.id)}`
      : `${campaign.name} has decided to carry on.\n\n${adminLink(campaign.id)}`)
}

/** customer.subscription.deleted: the subscription has ended. */
export async function handlePromotionSubscriptionDeleted(sub: Stripe.Subscription): Promise<void> {
  if (sub.metadata?.kind !== 'promotion') return
  const campaign = (await campaignBy('stripe_subscription_id', sub.id)) ?? (await campaignBy('id', sub.metadata.campaign_id))
  if (!campaign || campaign.cancelled_on) return
  const { data, error } = await createAdminClient().from('promotion_campaigns').update({
    cancelled_on: ukToday(), cancel_at_period_end: false,
    ...(['refunded', 'disputed'].includes(campaign.payment_status) ? {} : { payment_status: 'cancelled' }),
  }).eq('id', campaign.id).is('cancelled_on', null).select('id')
  check(error, 'campaign update failed')
  if (!data?.length) return
  const contact = await contactOf(campaign.enquiry_id)
  const lastDay = campaign.ends_on && campaign.ends_on >= ukToday() ? formatDay(campaign.ends_on) : null
  await Promise.all([
    notifyAdmin(`Subscription ended: ${campaign.name}`,
      `The monthly subscription ${sub.id} for ${campaign.name} has ended in Stripe.${lastDay ? ` The promotion stops by itself after ${lastDay}.` : ''}\n\n${adminLink(campaign.id)}`),
    contact.email
      ? sendPromotionCancelled({ to: contact.email, contactName: contact.name, podcastName: campaign.name, lastDay })
      : Promise.resolve(false),
  ])
}

/** The ledger payment a charge belongs to, or null when it isn't one of ours. */
async function ledgerPayment(paymentIntentId: string | null) {
  if (!paymentIntentId) return null
  const db = createAdminClient()
  const find = async (column: 'payment_intent_id' | 'external_id', value: string) => {
    const { data, error } = await db.from('promotion_payments').select('*').eq(column, value).eq('kind', 'payment').maybeSingle()
    check(error, 'payment lookup failed')
    return data as any
  }
  const direct = await find('payment_intent_id', paymentIntentId)
  if (direct) return direct
  // Recorded while Stripe wouldn't name the payment: go through the invoice instead
  try {
    const { data } = await getStripe().invoicePayments.list({ payment: { type: 'payment_intent', payment_intent: paymentIntentId }, limit: 1 })
    const invoiceId = idOf(data[0]?.invoice as string | { id: string } | undefined)
    const row = invoiceId ? await find('external_id', invoiceId) : null
    if (row) {
      const { error } = await db.from('promotion_payments').update({ payment_intent_id: paymentIntentId }).eq('external_id', row.external_id)
      check(error, 'payment update failed')
      return { ...row, payment_intent_id: paymentIntentId }
    }
  } catch (err) {
    console.error('Could not match a charge to an invoice:', err instanceof Error ? err.message : err)
  }
  return null
}

/** Stops the campaign when nothing it paid for is left; otherwise shortens it to what is. */
async function afterMoneyBack(campaignId: string, status: 'refunded' | 'disputed'): Promise<{ stopped: boolean }> {
  const db = createAdminClient()
  const rows = await campaignPayments(db, campaignId)
  const campaign = await campaignBy('id', campaignId)
  const monthly = campaignPackage(campaign?.package ?? '')?.billing === 'monthly'
  const nothingLeft = monthly ? monthsPaid(rows) === 0 : netPence(rows) <= 0
  if (status === 'disputed' || nothingLeft) {
    const { error } = await db.from('promotion_campaigns').update({
      payment_status: status,
      ...(status === 'refunded' ? { status: 'cancelled' } : campaign?.status === 'active' ? { status: 'paused' } : {}),
    }).eq('id', campaignId)
    check(error, 'campaign update failed')
    return { stopped: true }
  }
  await syncPaidPeriod(db, campaignId)
  return { stopped: false }
}

/** charge.refunded. `amount_refunded` is a running total, so only the difference is recorded. */
export async function handlePromotionRefund(charge: Stripe.Charge): Promise<'ignored' | 'duplicate' | 'recorded'> {
  const payment = await ledgerPayment(idOf(charge.payment_intent as string | Stripe.PaymentIntent | null))
  if (!payment) return 'ignored'
  const db = createAdminClient()
  const before = (await campaignPayments(db, payment.campaign_id))
    .filter(r => r.kind === 'refund' && r.payment_intent_id === payment.payment_intent_id).reduce((n, r) => n + r.amount_pence, 0)
  const amount = charge.amount_refunded - before
  const isNew = amount > 0 && await recordPayment(db, {
    campaign_id: payment.campaign_id, external_id: `refund:${charge.id}:${charge.amount_refunded}`, source: 'stripe', kind: 'refund', billing: payment.billing,
    product: payment.product, amount_pence: amount, currency: charge.currency, occurred_at: new Date().toISOString(), livemode: Boolean(charge.livemode),
    payment_intent_id: payment.payment_intent_id,
  })
  const { stopped } = await afterMoneyBack(payment.campaign_id, 'refunded')
  if (!isNew) return 'duplicate'
  const campaign = await campaignBy('id', payment.campaign_id)
  await notifyAdmin(`Refund recorded: ${campaign?.name ?? 'promotion'}`, [
    `${gbp(amount)} was refunded in Stripe for ${campaign?.name}.`,
    stopped ? 'Nothing paid for is left, so the campaign has been stopped.' : 'The campaign keeps running for what is still paid for.',
    ...(payment.billing === 'recurring' ? ['A refund does not cancel the subscription. If it should end, cancel it in Stripe as well.'] : []),
    '', adminLink(payment.campaign_id),
  ].join('\n'))
  return 'recorded'
}

/** charge.dispute.created / charge.dispute.closed */
export async function handlePromotionDispute(dispute: Stripe.Dispute): Promise<'ignored' | 'duplicate' | 'recorded'> {
  const payment = await ledgerPayment(idOf(dispute.payment_intent as string | Stripe.PaymentIntent | null))
  if (!payment) return 'ignored'
  const db = createAdminClient()
  const base = {
    campaign_id: payment.campaign_id, source: 'stripe' as const, billing: payment.billing, product: payment.product, amount_pence: dispute.amount,
    currency: dispute.currency, livemode: Boolean(dispute.livemode), payment_intent_id: payment.payment_intent_id,
  }
  const campaign = await campaignBy('id', payment.campaign_id)
  const opened = await recordPayment(db, { ...base, external_id: `dispute:${dispute.id}`, kind: 'dispute', occurred_at: iso(dispute.created) })
  if (dispute.status === 'won') {
    const won = await recordPayment(db, { ...base, external_id: `dispute_won:${dispute.id}`, kind: 'dispute_won', occurred_at: new Date().toISOString() })
    if (campaign?.payment_status === 'disputed') {
      const { error } = await db.from('promotion_campaigns').update({ payment_status: campaign.cancelled_on ? 'cancelled' : 'paid' }).eq('id', payment.campaign_id)
      check(error, 'campaign update failed')
      await syncPaidPeriod(db, payment.campaign_id)
    }
    if (won) await notifyAdmin(`Dispute won: ${campaign?.name}`, `${gbp(dispute.amount)} is yours again. The campaign was paused; set it to Active if it should carry on.\n\n${adminLink(payment.campaign_id)}`)
    return won ? 'recorded' : 'duplicate'
  }
  await afterMoneyBack(payment.campaign_id, 'disputed')
  if (!opened) return 'duplicate'
  await notifyAdmin(`ACTION NEEDED: payment disputed by ${campaign?.name}`,
    `The card holder has disputed ${gbp(dispute.amount)} (${dispute.reason}). The promotion is paused. Reply in Stripe before the deadline there; the campaign report is useful evidence.\n\n${adminLink(payment.campaign_id)}`)
  return 'recorded'
}
