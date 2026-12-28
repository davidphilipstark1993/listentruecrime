import { z } from 'zod'
import type Stripe from 'stripe'
import { campaignPackage, getPromotionPackage, PROMOTE_PATH, type CampaignPackageId, type PromotionPackage, type PromotionPackageId } from './packages'

// Self-serve "Book & Pay Now" for /promote-your-podcast. Pure helpers only, so
// the validation and the exact Stripe request can be unit-tested without a
// network. The route (app/api/promote/checkout) does the database and Stripe
// calls; the webhook (app/api/promote/webhooks/stripe) confirms payment.
//
// The price always comes from lib/promotion/packages.ts, never the request.

/** Marks our Checkout Sessions so the shop webhook leaves them alone, and vice versa. */
export const PROMOTION_CHECKOUT_KIND = 'promotion'

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Business days are UK days; a booking may ask for today up to a year ahead. */
function ukToday(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(now)
}

function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

const isRealDate = (v: string) => {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(v)) return false
  const d = new Date(`${v}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v) // rejects 31 Feb
}

/**
 * The podcast's website, or its ListenTrueCrime slug / profile address.
 * Returns which it is, so the route can link the campaign to the listing.
 */
export function parsePodcastReference(raw: string): { slug: string | null; website: string | null } {
  const value = raw.trim()
  if (!value) return { slug: null, website: null }
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`)
    const host = url.hostname.replace(/^www\./, '').toLowerCase()
    if (host === 'listentruecrime.com') {
      const m = url.pathname.match(/^\/podcasts\/([a-z0-9-]+)\/?$/i)
      return { slug: m ? m[1].toLowerCase() : null, website: null }
    }
    if (SLUG_RE.test(value.toLowerCase()) && !value.includes('.')) return { slug: value.toLowerCase(), website: null }
    if (!host.includes('.')) return { slug: null, website: null }
    return { slug: null, website: url.toString() }
  } catch {
    return { slug: null, website: null }
  }
}

export function checkoutSchema(now: Date = new Date()) {
  const today = ukToday(now)
  const latest = addDays(today, 365)
  return z
    .object({
      package: z.enum(['featured', 'newsletter', 'package']),
      podcast_name: z.string().trim().min(1, 'Enter your podcast’s name').max(200),
      podcast_ref: z.string().trim().min(1, 'Enter your podcast’s website or ListenTrueCrime page').max(500),
      contact_name: z.string().trim().min(1, 'Enter your name').max(120),
      email: z.string().trim().toLowerCase().email('Enter a valid email address').max(254),
      start_date: z
        .string()
        .trim()
        .refine(isRealDate, 'Enter a valid date')
        .refine(v => v >= today, 'Choose today or a later date')
        .refine(v => v <= latest, 'Choose a date within the next year'),
      // Honeypot: real people never see or fill it.
      website_url: z.string().max(0).optional().or(z.literal('')),
    })
    .superRefine((v, ctx) => {
      const ref = parsePodcastReference(v.podcast_ref)
      if (!ref.slug && !ref.website) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['podcast_ref'], message: 'Enter a website address or your ListenTrueCrime podcast page' })
      }
    })
}

export type CheckoutInput = z.infer<ReturnType<typeof checkoutSchema>>

export function checkoutMode(pkg: Pick<PromotionPackage, 'billing'>): 'subscription' | 'payment' {
  return pkg.billing === 'monthly' ? 'subscription' : 'payment'
}

export function packageOrThrow(id: PromotionPackageId): PromotionPackage {
  const pkg = getPromotionPackage(id)
  if (!pkg) throw new Error(`Unknown promotion package ${id}`)
  return pkg
}

/**
 * The exact Checkout Session request for a booking. Amounts come from the
 * package definition; campaign_id ties the payment back to our record.
 */
export function buildCheckoutSessionParams(args: {
  base: string
  campaignId: string
  input: { package: CampaignPackageId; podcast_name: string; email: string; start_date: string }
  /** Stripe coupon for the intro first month (lib/promotion/intro.ts). Featured only. */
  introCouponId?: string | null
  /** The price agreed for a Site-Wide Sponsor. Every other package has one fixed price. */
  agreedPence?: number | null
  /** Where Stripe's back link goes; defaults to the promote page. */
  cancelUrl?: string
  /** Paying an offer from the advertiser page: if the checkout expires, the offer stays open. */
  fromOffer?: boolean
  now?: Date
}): Stripe.Checkout.SessionCreateParams {
  const { base, campaignId, input } = args
  const pkg = campaignPackage(input.package)
  if (!pkg) throw new Error(`Unknown promotion package ${input.package}`)
  const mode = checkoutMode(pkg)
  const intro = Boolean(args.introCouponId && input.package === 'featured')
  const unitAmount = pkg.minPence === pkg.maxPence ? pkg.minPence : args.agreedPence
  if (!unitAmount || !Number.isInteger(unitAmount) || unitAmount < pkg.minPence || unitAmount > pkg.maxPence) {
    throw new Error(`The agreed price for ${pkg.name} is outside its published range`)
  }
  const metadata = {
    kind: PROMOTION_CHECKOUT_KIND,
    campaign_id: campaignId,
    package: pkg.id,
    podcast_name: input.podcast_name.slice(0, 200),
    requested_start: input.start_date,
    ...(intro ? { intro_first_month: 'true' } : {}),
    ...(args.fromOffer ? { from_offer: 'true' } : {}),
  }
  return {
    mode,
    locale: 'en-GB',
    customer_email: input.email,
    client_reference_id: campaignId,
    metadata,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: 'gbp',
        unit_amount: unitAmount,
        product_data: {
          name: `${pkg.name}: ${input.podcast_name}`.slice(0, 250),
          description: 'ListenTrueCrime promotion. Clearly labelled as promoted; no effect on editorial ratings.',
        },
        ...(mode === 'subscription' ? { recurring: { interval: 'month' as const } } : {}),
      },
    }],
    ...(mode === 'subscription'
      ? { subscription_data: { metadata, description: `${pkg.name}: ${input.podcast_name}`.slice(0, 500) } }
      : {
          payment_intent_data: { metadata, description: `${pkg.name}: ${input.podcast_name}`.slice(0, 500) },
        }),
    // Stripe accepts either a discount or promotion codes, never both.
    ...(intro ? { discounts: [{ coupon: args.introCouponId! }] } : { allow_promotion_codes: false }),
    // LTC sells promotion as itself, not through Stripe as merchant of record:
    // keep Managed Payments off explicitly so an account-level default can't
    // turn it on for these sessions.
    managed_payments: { enabled: false },
    // Matches how long a place at the intro price is held, so a stale page can't take a fourth.
    expires_at: Math.floor((args.now ?? new Date()).getTime() / 1000) + 60 * 60,
    success_url: `${base}${PROMOTE_PATH}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: args.cancelUrl ?? `${base}${PROMOTE_PATH}?cancelled=1`,
  }
}

/** True for Checkout Sessions created by this flow. */
export function isPromotionSession(obj: { metadata?: Stripe.Metadata | null } | null | undefined): boolean {
  return obj?.metadata?.kind === PROMOTION_CHECKOUT_KIND && Boolean(obj.metadata?.campaign_id)
}
