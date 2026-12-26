import type Stripe from 'stripe'
import type { SupabaseClient } from '@supabase/supabase-js'
import { BASE } from '@/lib/seo/config'
import { getStripe } from '@/lib/shop/stripe'
import { ukToday, type PromotionCampaign } from './campaigns'
import { buildCheckoutSessionParams } from './checkout'
import { countIntroBookings, ensureIntroCoupon, featuredIntro, introSlotsLeft } from './intro'
import { campaignPackage } from './packages'
import { advertiserLink } from './payments'

// The advertiser's private page: /advertiser/<token>. The token is the only key,
// so everything here is limited to the one campaign it belongs to.

export const TOKEN_RE = /^[0-9a-f]{48}$/

export type PortalCampaign = PromotionCampaign & { podcast: { title: string; slug: string } | null; enquiry: { name: string; email: string } | null }

export async function campaignByToken(db: SupabaseClient, token: string): Promise<PortalCampaign | null> {
  if (!TOKEN_RE.test(token)) return null
  const { data, error } = await db.from('promotion_campaigns')
    .select('*, podcast:podcasts(title, slug), enquiry:podcast_promotion_enquiries(name, email)').eq('advertiser_token', token).maybeSingle()
  if (error) throw new Error(error.message)
  return data as unknown as PortalCampaign | null
}

/** An agreed offer that can be paid online now, and for how much. */
export function payable(c: Pick<PromotionCampaign, 'status' | 'payment_status' | 'is_trial' | 'package' | 'agreed_price_pence'>): number | null {
  if (c.is_trial || !['offer_sent', 'agreed', 'pending_payment'].includes(c.status) || !['none', 'invoiced', 'pending'].includes(c.payment_status)) return null
  const pkg = campaignPackage(c.package)
  if (!pkg || !c.agreed_price_pence) return null
  const intro = c.package === 'featured' ? featuredIntro()?.intro.pricePence : undefined
  const ok = c.agreed_price_pence === intro || (c.agreed_price_pence >= pkg.minPence && c.agreed_price_pence <= pkg.maxPence)
  return ok ? c.agreed_price_pence : null
}

export type PayResult = { ok: true; url: string } | { ok: false; error: string; status: number }

/** Opens Stripe Checkout for an agreed offer. One open checkout per campaign, so a double click can't pay twice. */
export async function startOfferPayment(db: SupabaseClient, c: PortalCampaign, now = new Date()): Promise<PayResult> {
  const amount = payable(c)
  if (amount === null) return { ok: false, status: 409, error: 'There is nothing to pay for this campaign at the moment.' }
  if (!c.enquiry?.email) return { ok: false, status: 409, error: 'We need your email address first. Please reply to our last message.' }
  const stripe = getStripe()

  if (c.status === 'pending_payment') {
    const open = c.stripe_checkout_session_id ? await stripe.checkout.sessions.retrieve(c.stripe_checkout_session_id) : null
    if (open?.status === 'open' && open.url) return { ok: true, url: open.url }
    if (open?.status === 'complete') return { ok: false, status: 409, error: 'Your payment is being confirmed. Please check back in a few minutes.' }
    if (!open) return { ok: false, status: 409, error: 'A payment page is already being opened. Please try again in a minute.' }
  }

  if (c.package === 'site_sponsor') {
    const { data, error } = await db.from('promotion_campaigns').select('id').eq('package', 'site_sponsor').neq('id', c.id)
      .in('status', ['pending_payment', 'booked', 'agreed', 'active', 'paused']).is('cancelled_on', null).limit(1)
    if (error) throw new Error(error.message)
    if (data?.length) return { ok: false, status: 409, error: 'Another sponsor has just taken these dates. Reply to our last email and we’ll find you the next free month.' }
  }

  // Before claiming, so this offer doesn't count against its own intro place
  const introPkg = c.package === 'featured' ? featuredIntro() : null
  const wantsIntro = Boolean(introPkg && amount === introPkg.intro.pricePence)
  if (wantsIntro && introSlotsLeft(introPkg!, await countIntroBookings(db, introPkg!)) <= 0) {
    return { ok: false, status: 409, error: 'The introductory places have all been taken. Reply to our last email and we’ll send an updated offer.' }
  }

  const claimed = await db.from('promotion_campaigns').update({ status: 'pending_payment', payment_status: 'pending', stripe_checkout_session_id: null })
    .eq('id', c.id).eq('status', c.status).in('payment_status', ['none', 'invoiced', 'pending']).select('id')
  if (claimed.error) throw new Error(claimed.error.message)
  if (!claimed.data?.length) return { ok: false, status: 409, error: 'This offer has just changed. Reload the page.' }

  try {
    const start = c.requested_start_on && c.requested_start_on > ukToday(now) ? c.requested_start_on : ukToday(now)
    const params = buildCheckoutSessionParams({
      base: BASE, campaignId: c.id, agreedPence: amount, cancelUrl: advertiserLink(c.advertiser_token!), fromOffer: true, now,
      introCouponId: wantsIntro ? await ensureIntroCoupon(stripe, introPkg!) : null,
      input: { package: c.package, podcast_name: c.name, email: c.enquiry.email, start_date: start },
    })
    const session = await stripe.checkout.sessions.create(params)
    const saved = await db.from('promotion_campaigns').update({ stripe_checkout_session_id: session.id }).eq('id', c.id)
    if (saved.error || !session.url) {
      await stripe.checkout.sessions.expire(session.id)
      throw new Error(saved.error?.message ?? 'Stripe returned no checkout URL')
    }
    return { ok: true, url: session.url }
  } catch (err) {
    await db.from('promotion_campaigns').update({ status: 'offer_sent', payment_status: 'none' }).eq('id', c.id).eq('status', 'pending_payment')
    throw err
  }
}

const PORTAL_TAG = 'ltc_promotion_v1'

/** Our own billing portal settings: card, invoices and cancel at the end of the paid month. Created once, then reused. */
async function portalConfiguration(stripe: Stripe): Promise<string> {
  const { data } = await stripe.billingPortal.configurations.list({ active: true, limit: 100 })
  const existing = data.find(c => c.metadata?.tag === PORTAL_TAG)
  if (existing) return existing.id
  const created = await stripe.billingPortal.configurations.create({
    metadata: { tag: PORTAL_TAG },
    business_profile: { headline: 'ListenTrueCrime promotion', privacy_policy_url: `${BASE}/privacy`, terms_of_service_url: `${BASE}/terms` },
    features: {
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      customer_update: { enabled: true, allowed_updates: ['email', 'address', 'name'] },
      subscription_cancel: { enabled: true, mode: 'at_period_end' },
    },
  })
  return created.id
}

export async function billingPortalUrl(c: PortalCampaign): Promise<string | null> {
  if (!c.stripe_customer_id || !c.stripe_subscription_id) return null
  const stripe = getStripe()
  const session = await stripe.billingPortal.sessions.create({
    customer: c.stripe_customer_id, configuration: await portalConfiguration(stripe), return_url: advertiserLink(c.advertiser_token!),
  })
  return session.url
}
