// Single source of truth for the "Promote Your Podcast" offer. Prices,
// inclusions and CTA labels are provisional — edit them here and every
// surface (landing page cards, enquiry form options, structured data,
// admin labels, confirmation emails) picks the change up.
//
// Each package can be booked and paid online (Stripe Checkout, see
// lib/promotion/checkout.ts) or discussed first through the enquiry form.
// `pricePence` is what Stripe charges; `price` is only the label.

export type PromotionPackageId = 'featured' | 'newsletter' | 'package'
/** Enquiry-only tiers: no Book & Pay button, priced per brief. */
export type PromotionEnquiryTierId = 'site_sponsor'
export type PromotionInterest = PromotionPackageId | PromotionEnquiryTierId | 'free_listing' | 'not_sure'

export interface PromotionPackage {
  id: PromotionPackageId
  name: string
  price: string
  /** Machine-readable price for structured data. `from: true` means "from £X". */
  schemaPrice: { amount: number; from: boolean; unit?: 'MONTH' }
  /** Amount charged by Stripe Checkout, in pence (GBP). */
  pricePence: number
  /** 'monthly' is a Stripe subscription; 'one_off' a single payment. */
  billing: 'monthly' | 'one_off'
  summary: string
  includes: string[]
  note?: string
  cta: string
  highlighted?: boolean
  /**
   * Introductory first-month price for a monthly package. Checkout applies it
   * (as a one-off Stripe discount) only while fewer than `slots` intro
   * bookings have been taken; see lib/promotion/intro.ts.
   */
  intro?: { pricePence: number; price: string; slots: number; badge: string }
}

export const promotionPackages: PromotionPackage[] = [
  {
    id: 'featured',
    name: 'Featured Podcast',
    price: '£49 / month',
    schemaPrice: { amount: 49, from: false, unit: 'MONTH' },
    pricePence: 4900,
    billing: 'monthly',
    summary: 'Ongoing visibility for your show in the places listeners go looking for something new.',
    includes: [
      'Live placement in the homepage “Featured this month” strip and on /best-true-crime-podcasts',
      'Featured placement on relevant ListenTrueCrime pages',
      'Enhanced podcast profile',
      'Featured podcast badge, clearly labelled as promoted',
      'Promotional link to your podcast',
      'Inclusion in relevant discovery areas',
      'Monthly click and impression reporting',
    ],
    cta: 'Enquire About Featured',
    intro: {
      pricePence: 2900,
      price: '£29',
      slots: 3,
      badge: 'Intro Offer: £29 for your first month (first 3 indie shows), then £49/mo — cancel anytime.',
    },
  },
  {
    id: 'newsletter',
    name: 'Newsletter Promotion',
    price: '£75',
    schemaPrice: { amount: 75, from: false },
    pricePence: 7500,
    billing: 'one_off',
    summary: 'A single promotional slot in the weekly ListenTrueCrime newsletter.',
    includes: [
      'Promotional placement in a ListenTrueCrime newsletter',
      'Your podcast description',
      'Artwork',
      'Direct listening link',
      'Clearly labelled as a sponsored placement',
      'Click reporting after the issue goes out',
    ],
    note: 'Newsletter placements are subject to availability and editorial suitability. If we can’t run yours, we refund in full.',
    cta: 'Ask About Newsletter Promotion',
  },
  {
    id: 'package',
    name: 'Podcast Promotion Package',
    price: '£149',
    schemaPrice: { amount: 149, from: false },
    pricePence: 14900,
    billing: 'one_off',
    summary: 'A planned campaign combining site placement and newsletter exposure.',
    includes: [
      'Featured podcast placement',
      'Enhanced podcast profile',
      'Newsletter promotional opportunity',
      'Promotional article or content opportunity where appropriate',
      'Links to your podcast',
      'Campaign period agreed in advance',
      'Monthly click and impression reporting',
    ],
    cta: 'Discuss a Promotion Package',
    highlighted: true,
  },
]

/** Everything a campaign can be sold as. Site-Wide Sponsor is agreed by enquiry, then paid online. */
export type CampaignPackageId = PromotionPackageId | PromotionEnquiryTierId
export const CAMPAIGN_PACKAGE_IDS = ['featured', 'newsletter', 'package', 'site_sponsor'] as const satisfies readonly CampaignPackageId[]

export interface PromotionEnquiryTier {
  id: PromotionEnquiryTierId
  name: string
  price: string
  schemaPrice: { min: number; max: number; unit: 'MONTH' }
  summary: string
  audience: string
  includes: string[]
  cta: string
}

/** Top tier, sold by enquiry: the price depends on the month and what is booked. */
export const siteSponsorTier: PromotionEnquiryTier = {
  id: 'site_sponsor',
  name: 'Site-Wide Sponsor',
  price: '£250–£350 / month',
  schemaPrice: { min: 250, max: 350, unit: 'MONTH' },
  summary: 'One sponsor across the whole site and every Sunday newsletter for a month.',
  audience: 'For true crime podcast networks, podcast PR agencies, murder-mystery box and game brands, true crime publishers and events.',
  includes: [
    'Exclusive sponsor banner and featured placement on the homepage',
    'Sponsor placement on /best-true-crime-podcasts and podcast review pages',
    'A dedicated sponsor callout in all four Sunday newsletters that month',
    'Clearly labelled as sponsored, with no say in our reviews or ratings',
    'Monthly click and impression reporting',
  ],
  cta: 'Enquire about sponsorship',
}

export const PROMOTION_INTEREST_OPTIONS: { value: PromotionInterest; label: string }[] = [
  ...promotionPackages.map(p => ({ value: p.id, label: p.name })),
  { value: siteSponsorTier.id, label: siteSponsorTier.name },
  { value: 'free_listing', label: 'Free listing only' },
  { value: 'not_sure', label: "Not sure / I'd like advice" },
]

export const PROMOTION_INTEREST_VALUES = PROMOTION_INTEREST_OPTIONS.map(o => o.value) as [PromotionInterest, ...PromotionInterest[]]

export function promotionInterestLabel(value: string): string {
  return PROMOTION_INTEREST_OPTIONS.find(o => o.value === value)?.label ?? value
}

export const CAMPAIGN_TIMING_OPTIONS = [
  { value: 'asap', label: 'As soon as possible' },
  { value: 'within_month', label: 'Within the next month' },
  { value: '1_3_months', label: 'In one to three months' },
  { value: 'flexible', label: 'Later / flexible' },
  { value: 'not_sure', label: 'Not sure yet' },
] as const

export type CampaignTiming = (typeof CAMPAIGN_TIMING_OPTIONS)[number]['value']
export const CAMPAIGN_TIMING_VALUES = CAMPAIGN_TIMING_OPTIONS.map(o => o.value) as [CampaignTiming, ...CampaignTiming[]]

export function campaignTimingLabel(value: string | null): string {
  if (!value) return 'Not specified'
  return CAMPAIGN_TIMING_OPTIONS.find(o => o.value === value)?.label ?? value
}

export const PROMOTION_ENQUIRY_STATUSES = ['new', 'contacted', 'quoted', 'won', 'declined', 'completed'] as const
export type PromotionEnquiryStatus = (typeof PROMOTION_ENQUIRY_STATUSES)[number]

export const PROMOTE_PATH = '/promote-your-podcast'
export const PROMOTE_CONTACT_PATH = '/promote-your-podcast/contact'

export function getPromotionPackage(id: string): PromotionPackage | null {
  return promotionPackages.find(p => p.id === id) ?? null
}

/** Name, billing and the only amounts that may be charged for a campaign package. */
export function campaignPackage(id: string): { id: CampaignPackageId; name: string; billing: 'monthly' | 'one_off'; minPence: number; maxPence: number } | null {
  if (id === siteSponsorTier.id) {
    return { id: siteSponsorTier.id, name: siteSponsorTier.name, billing: 'monthly', minPence: siteSponsorTier.schemaPrice.min * 100, maxPence: siteSponsorTier.schemaPrice.max * 100 }
  }
  const pkg = getPromotionPackage(id)
  return pkg && { id: pkg.id, name: pkg.name, billing: pkg.billing, minPence: pkg.pricePence, maxPence: pkg.pricePence }
}

export function enquiryHref(interest?: PromotionInterest) {
  return interest ? `${PROMOTE_CONTACT_PATH}?package=${interest}` : PROMOTE_CONTACT_PATH
}

/**
 * A Site-Wide Sponsor enquiry stored where the database predates migration 052:
 * kept as 'not_sure', with the tier at the start of the message.
 */
export function siteSponsorFallback<T extends { package_interest: PromotionInterest; message: string | null }>(enquiry: T): T {
  const tag = `[${siteSponsorTier.name}]`
  return { ...enquiry, package_interest: 'not_sure', message: enquiry.message ? `${tag} ${enquiry.message}` : tag }
}
