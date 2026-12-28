import type { CampaignPackageId } from './packages'

// Promotion campaigns: the rules shared by the admin, the public slots, the
// tracking endpoint and the newsletter. Pure functions only, so every one of
// those places answers "is this campaign running?" in exactly the same way.

export const CAMPAIGN_STATUSES = ['draft', 'pending_payment', 'offer_sent', 'booked', 'agreed', 'active', 'paused', 'completed', 'cancelled'] as const
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number]

export const CAMPAIGN_STATUS_LABEL: Record<CampaignStatus, string> = {
  draft: 'Draft',
  pending_payment: 'Checkout started, not paid',
  booked: 'Paid online, needs dates',
  offer_sent: 'Offer sent, awaiting reply',
  agreed: 'Agreed, not running',
  active: 'Active',
  paused: 'Paused',
  completed: 'Completed',
  cancelled: 'Cancelled / declined',
}

export const RENEWAL_CONSENTS = ['not_asked', 'given', 'declined'] as const
export type RenewalConsent = (typeof RENEWAL_CONSENTS)[number]
export const RENEWAL_LABEL: Record<RenewalConsent, string> = { not_asked: 'Not asked', given: 'Consent given', declined: 'Declined' }

export const PAYMENT_STATUSES = ['none', 'pending', 'invoiced', 'paid', 'failed', 'cancelled', 'waived', 'refunded', 'disputed'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]
export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  none: 'Not invoiced',
  pending: 'Checkout started',
  invoiced: 'Invoiced, unpaid',
  paid: 'Paid',
  failed: 'Payment failed',
  cancelled: 'Subscription cancelled',
  waived: 'No charge',
  refunded: 'Refunded',
  disputed: 'Disputed',
}

export interface PromotionCampaign {
  id: string
  created_at: string
  updated_at: string
  name: string
  enquiry_id: string
  podcast_id: string | null
  package: CampaignPackageId
  status: CampaignStatus
  starts_on: string | null
  ends_on: string | null
  accepted_on: string | null
  is_trial: boolean
  agreed_price_pence: number | null
  renewal_consent: RenewalConsent
  renewal_consent_on: string | null
  payment_status: PaymentStatus
  payment_reference: string | null
  admin_notes: string | null
  /** Self-serve bookings only (migration 050). */
  stripe_checkout_session_id?: string | null
  stripe_subscription_id?: string | null
  requested_start_on?: string | null
  /** Migration 053. */
  stripe_customer_id?: string | null
  stripe_payment_intent_id?: string | null
  monthly_price_pence?: number | null
  cancel_at_period_end?: boolean
  current_period_end?: string | null
  subscription_started_on?: string | null
  cancelled_on?: string | null
  newsletter_issue_on?: string | null
  advertiser_token?: string
}

export type CampaignSchedule = Pick<PromotionCampaign, 'status' | 'starts_on' | 'ends_on'>

// ─── Dates ───────────────────────────────────────────────────────────────────
// Campaigns are agreed in whole UK days, so they are stored as plain dates.

/** Today's date in the UK, as YYYY-MM-DD. */
export function ukToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(now)
}

/** The instant a UK calendar day begins, allowing for British Summer Time. */
export function ukMidnight(day: string): Date {
  const utc = new Date(`${day}T00:00:00Z`)
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', hourCycle: 'h23' }).format(utc))
  return new Date(utc.getTime() - hour * 3600_000)
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** The same day `n` months later, or the last day of a shorter month. */
export function addCalendarMonths(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0))
  last.setUTCDate(Math.min(d, last.getUTCDate()))
  return last.toISOString().slice(0, 10)
}

/** Last day (inclusive) covered by `months` paid months from the start date. */
export function paidThrough(startsOn: string, months: number): string {
  return addDays(addCalendarMonths(startsOn, months), -1)
}

// ─── State ───────────────────────────────────────────────────────────────────

export type CampaignState = Exclude<CampaignStatus, 'active'> | 'scheduled' | 'live' | 'ended'

/** The status plus the calendar: an 'active' campaign is only live between its agreed dates. */
export function campaignState(c: CampaignSchedule, now: Date = new Date()): CampaignState {
  if (c.status !== 'active') return c.status
  if (!c.starts_on || !c.ends_on) return 'ended' // can't happen in the database; never show it if it does
  const today = ukToday(now)
  if (today < c.starts_on) return 'scheduled'
  if (today > c.ends_on) return 'ended'
  return 'live'
}

export const CAMPAIGN_STATE_LABEL: Record<CampaignState, string> = {
  draft: CAMPAIGN_STATUS_LABEL.draft,
  pending_payment: CAMPAIGN_STATUS_LABEL.pending_payment,
  booked: CAMPAIGN_STATUS_LABEL.booked,
  offer_sent: CAMPAIGN_STATUS_LABEL.offer_sent,
  agreed: CAMPAIGN_STATUS_LABEL.agreed,
  paused: CAMPAIGN_STATUS_LABEL.paused,
  completed: CAMPAIGN_STATUS_LABEL.completed,
  cancelled: CAMPAIGN_STATUS_LABEL.cancelled,
  scheduled: 'Scheduled',
  live: 'Live',
  ended: 'Ended (expired)',
}

interface CampaignLinkedAd {
  campaign_id?: string | null
  campaign?: CampaignSchedule | null
  starts_at: string | null
  ends_at: string | null
}

/**
 * Narrows an advert's own schedule to its campaign's agreed dates, so every
 * later "is it live?" check honours both. House adverts pass through.
 * Returns null (never shown, never counted) unless the campaign is active;
 * a campaign that can't be read also counts as not active.
 */
export function withinCampaign<T extends CampaignLinkedAd>(ad: T): T | null {
  if (!ad.campaign_id) return ad
  const c = ad.campaign
  if (!c || c.status !== 'active' || !c.starts_on || !c.ends_on) return null
  const start = ukMidnight(c.starts_on)
  const end = ukMidnight(addDays(c.ends_on, 1)) // the end date is inclusive
  return {
    ...ad,
    starts_at: (ad.starts_at && new Date(ad.starts_at) > start ? new Date(ad.starts_at) : start).toISOString(),
    ends_at: (ad.ends_at && new Date(ad.ends_at) < end ? new Date(ad.ends_at) : end).toISOString(),
  }
}

// ─── Display ─────────────────────────────────────────────────────────────────

export function formatDay(day: string | null): string {
  return day ? new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not set'
}

export function formatPence(pence: number | null): string {
  return pence === null ? 'Not set' : `£${(pence / 100).toFixed(2)}`
}
