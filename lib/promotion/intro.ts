import type { SupabaseClient } from '@supabase/supabase-js'
import type Stripe from 'stripe'
import { getPromotionPackage, type PromotionPackage } from './packages'

// The Featured Podcast introductory first month (see `intro` in packages.ts).
//
// An intro booking is a Featured campaign whose agreed first payment is the
// intro price. Any that has ever been paid counts against the limit, even if later cancelled, and so do pending ones from
// the last hour, so two people paying at once can't both take the last place.
// Checkout charges the intro price by attaching a one-off Stripe coupon for
// the difference, so the subscription renews at the full monthly price.

/** Fixed id, so the coupon is created once and reused (no env setting needed). */
export const INTRO_COUPON_ID = 'ltc-featured-intro-first-month'

const PENDING_HOLD_MS = 60 * 60 * 1000

export type IntroPackage = PromotionPackage & { intro: NonNullable<PromotionPackage['intro']> }

export function featuredIntro(): IntroPackage | null {
  const pkg = getPromotionPackage('featured')
  return pkg?.intro ? (pkg as IntroPackage) : null
}

/** Places left at the intro price, given how many intro bookings are taken. */
export function introSlotsLeft(pkg: IntroPackage, taken: number): number {
  return Math.max(0, pkg.intro.slots - taken)
}

/** How many intro bookings are taken: paid, or pending from the last hour. */
export async function countIntroBookings(db: SupabaseClient, pkg: IntroPackage, now: Date = new Date()): Promise<number> {
  const since = new Date(now.getTime() - PENDING_HOLD_MS).toISOString()
  const { count, error } = await db
    .from('promotion_campaigns')
    .select('id', { count: 'exact', head: true })
    .eq('package', pkg.id)
    .eq('agreed_price_pence', pkg.intro.pricePence)
    .or(`payment_status.in.(paid,failed,cancelled,disputed),and(payment_status.eq.pending,created_at.gte.${since})`)
  // If we can't tell, assume the offer has gone: never promise a price checkout may not honour.
  if (error || count == null) return pkg.intro.slots
  return count
}

/** True while the intro price can still be booked. */
export async function introAvailable(db: SupabaseClient, now: Date = new Date()): Promise<boolean> {
  const pkg = featuredIntro()
  if (!pkg) return false
  return introSlotsLeft(pkg, await countIntroBookings(db, pkg, now)) > 0
}

/** The one-off coupon: full price minus intro price, first invoice only. */
export function introCouponParams(pkg: IntroPackage): Stripe.CouponCreateParams {
  return {
    id: INTRO_COUPON_ID,
    amount_off: pkg.pricePence - pkg.intro.pricePence,
    currency: 'gbp',
    duration: 'once',
    name: `${pkg.name}: intro first month`,
  }
}

/** Fetches the intro coupon, creating it the first time. */
export async function ensureIntroCoupon(stripe: Stripe, pkg: IntroPackage): Promise<string> {
  const params = introCouponParams(pkg)
  try {
    const existing = await stripe.coupons.retrieve(INTRO_COUPON_ID)
    if (existing.valid && existing.amount_off === params.amount_off && existing.currency === 'gbp' && existing.duration === 'once') {
      return existing.id
    }
    throw new Error(`Stripe coupon ${INTRO_COUPON_ID} exists but does not match the intro offer`)
  } catch (err) {
    if ((err as { code?: string })?.code !== 'resource_missing') throw err
  }
  const created = await stripe.coupons.create(params)
  return created.id
}
