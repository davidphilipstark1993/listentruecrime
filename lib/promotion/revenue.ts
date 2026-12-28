import type { SupabaseClient } from '@supabase/supabase-js'
import { AD_PLACEMENTS } from '@/lib/ads/placements'
import { ukDate } from '@/lib/growth/dates'
import { addDays, ukToday, type PromotionCampaign } from './campaigns'
import { loadPlacedAds, slotAvailability, type SlotAvailability } from './inventory'
import { isVerified, netPence, type PaymentRow } from './ledger'
import { campaignPackage, getPromotionPackage } from './packages'

// Every money figure we report. MRR is what active subscriptions last actually
// paid: no one-off sales, failed or unpaid bills, proposals, adverts or
// affiliate income. Those are shown separately, or as unavailable.

export const MRR_TARGET_PENCE = 100_000
export const MRR_MILESTONES = [
  { by: '2027-01-31', pence: 29_400 },
  { by: '2027-02-28', pence: 83_900 },
  { by: '2027-03-31', pence: 100_000 },
] as const

export type RevenueCampaign = Pick<PromotionCampaign, 'id' | 'name' | 'package' | 'status' | 'payment_status' | 'agreed_price_pence' | 'starts_on' | 'ends_on' |
  'stripe_subscription_id' | 'monthly_price_pence' | 'cancel_at_period_end' | 'subscription_started_on' | 'cancelled_on'>

export interface RevenueSummary {
  today: string
  mrrPence: number
  arrPence: number
  /** MRR once intro prices end and booked cancellations take effect. */
  nextMrrPence: number
  targetPercent: number
  nextMilestone: { by: string; pence: number; shortfallPence: number } | null
  activeSubscriptions: number
  /** Customers with a running or booked campaign that has been paid for, including one-off. */
  payingCustomers: number
  collected: { last7: number; month: number; allTime: number }
  oneOffMonthPence: number
  refundsMonthPence: number
  newSubscriptionsMonth: number
  cancellationsMonth: number
  /** Cancelled this month ÷ active when the month began. Null when nobody was active then. */
  churnPercent: number | null
  newCustomers7: string[]
  lostCustomers7: string[]
  outstanding: { id: string; name: string; pence: number; reason: string }[]
  byProduct: { product: string; name: string; mrrPence: number; monthPence: number; allTimePence: number }[]
}

export function summariseRevenue(campaigns: RevenueCampaign[], payments: PaymentRow[], now: Date): RevenueSummary {
  const today = ukToday(now)
  const month = today.slice(0, 7)
  const weekAgo = addDays(today, -7)
  const real = payments.filter(p => isVerified(p) && p.currency === 'gbp')
  const paidIds = new Set(real.filter(p => p.kind === 'payment').map(p => p.campaign_id))
  const day = (p: PaymentRow) => ukDate(p.occurred_at)
  const inMonth = real.filter(p => day(p).startsWith(month))

  const subscribers = campaigns.filter(c => c.stripe_subscription_id && c.subscription_started_on && paidIds.has(c.id))
  const active = subscribers.filter(c => !c.cancelled_on && c.payment_status === 'paid')
  const mrrPence = active.reduce((n, c) => n + (c.monthly_price_pence ?? 0), 0)
  const nextPrice = (c: RevenueCampaign) => getPromotionPackage(c.package)?.pricePence ?? c.monthly_price_pence ?? 0

  const startOfMonth = `${month}-01`
  const activeAtStart = subscribers.filter(c => c.subscription_started_on! < startOfMonth && (!c.cancelled_on || c.cancelled_on >= startOfMonth))
  const cancelledThisMonth = subscribers.filter(c => c.cancelled_on?.startsWith(month))
  const churned = activeAtStart.filter(c => c.cancelled_on?.startsWith(month)).length
  const milestone = MRR_MILESTONES.find(m => m.by >= today) ?? null

  const firstPaid = new Map<string, string>()
  for (const p of real) {
    if (p.kind !== 'payment' || !p.campaign_id) continue
    const d = day(p)
    if (!firstPaid.has(p.campaign_id) || d < firstPaid.get(p.campaign_id)!) firstPaid.set(p.campaign_id, d)
  }
  const nameOf = new Map(campaigns.map(c => [c.id, c.name]))

  return {
    today,
    mrrPence,
    arrPence: mrrPence * 12,
    nextMrrPence: active.filter(c => !c.cancel_at_period_end).reduce((n, c) => n + nextPrice(c), 0),
    targetPercent: Math.round((mrrPence / MRR_TARGET_PENCE) * 100),
    nextMilestone: milestone && { ...milestone, shortfallPence: Math.max(0, milestone.pence - mrrPence) },
    activeSubscriptions: active.length,
    payingCustomers: campaigns.filter(c => paidIds.has(c.id) && ['booked', 'agreed', 'active'].includes(c.status) && ['paid', 'cancelled', 'failed'].includes(c.payment_status) && (!c.ends_on || c.ends_on >= today)).length,
    collected: { last7: netPence(real.filter(p => day(p) >= weekAgo && day(p) < today)), month: netPence(inMonth), allTime: netPence(real) },
    oneOffMonthPence: netPence(inMonth.filter(p => p.billing === 'one_off')),
    refundsMonthPence: inMonth.filter(p => p.kind === 'refund').reduce((n, p) => n + p.amount_pence, 0),
    newSubscriptionsMonth: subscribers.filter(c => c.subscription_started_on!.startsWith(month)).length,
    cancellationsMonth: cancelledThisMonth.length,
    churnPercent: activeAtStart.length ? Math.round((churned / activeAtStart.length) * 1000) / 10 : null,
    newCustomers7: Array.from(firstPaid).filter(([, d]) => d >= weekAgo && d < today).map(([id]) => nameOf.get(id) ?? 'Unknown'),
    lostCustomers7: subscribers.filter(c => c.cancelled_on && c.cancelled_on >= weekAgo && c.cancelled_on < today).map(c => c.name),
    outstanding: campaigns.filter(c => c.payment_status === 'failed' || c.payment_status === 'invoiced').map(c => ({
      id: c.id, name: c.name, pence: c.payment_status === 'failed' ? nextPrice(c) : c.agreed_price_pence ?? 0,
      reason: c.payment_status === 'failed' ? 'Renewal failed' : 'Invoice not paid',
    })),
    byProduct: (['featured', 'newsletter', 'package', 'site_sponsor'] as const).map(product => ({
      product, name: campaignPackage(product)!.name,
      mrrPence: active.filter(c => c.package === product).reduce((n, c) => n + (c.monthly_price_pence ?? 0), 0),
      monthPence: netPence(inMonth.filter(p => p.product === product)),
      allTimePence: netPence(real.filter(p => p.product === product)),
    })),
  }
}

/** A figure we may not have. `value` is null when it isn't available, and `note` always says why or where it is from. */
export interface Sourced { value: string | null; note: string }

export interface RevenueReport extends RevenueSummary {
  pipeline: { openCount: number; valuePence: number; byStage: { stage: string; count: number; valuePence: number }[]; followUpsDue: number }
  affiliate: Sourced
  adRevenue: Sourced
  inventory: SlotAvailability[]
  newsletterIssuesBooked: string[]
}

const OPEN_STAGES = ['new', 'qualified', 'contacted', 'replied', 'proposal']

async function rows<T>(q: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const { data, error } = await q
  if (error) throw new Error(error.message)
  return (data ?? []) as T[]
}

/** Throws if the ledger, campaigns or CRM can't be read: a failed query must never look like £0. */
export async function loadRevenue(db: SupabaseClient, now = new Date()): Promise<RevenueReport> {
  const today = ukToday(now)
  const [campaigns, payments, prospects, earnings, placed, issues] = await Promise.all([
    rows<RevenueCampaign>(db.from('promotion_campaigns').select('id, name, package, status, payment_status, agreed_price_pence, starts_on, ends_on, stripe_subscription_id, monthly_price_pence, cancel_at_period_end, subscription_started_on, cancelled_on').limit(1000)),
    rows<PaymentRow>(db.from('promotion_payments').select('*').order('occurred_at', { ascending: false }).limit(1000)),
    rows<{ stage: string; estimated_value_pence: number; next_follow_up_on: string | null }>(db.from('sales_prospects').select('stage, estimated_value_pence, next_follow_up_on').limit(1000)),
    rows<{ earnings: number; currency: string; report_date: string }>(db.from('affiliate_earnings').select('earnings, currency, report_date').gte('report_date', addDays(today, -30)).limit(1000)),
    loadPlacedAds(db),
    rows<{ newsletter_issue_on: string }>(db.from('promotion_campaigns').select('newsletter_issue_on').gte('newsletter_issue_on', today).neq('status', 'cancelled').order('newsletter_issue_on')),
  ])
  if (payments.length === 1000) throw new Error('The payments list has outgrown this report: page the query in lib/promotion/revenue.ts')
  const open = prospects.filter(p => OPEN_STAGES.includes(p.stage))
  const byCurrency = new Map<string, number>()
  for (const e of earnings) byCurrency.set(e.currency, (byCurrency.get(e.currency) ?? 0) + Number(e.earnings))
  const newest = earnings.map(e => e.report_date).sort().at(-1)
  return {
    ...summariseRevenue(campaigns, payments, now),
    pipeline: {
      openCount: open.length,
      valuePence: open.reduce((n, p) => n + p.estimated_value_pence, 0),
      byStage: OPEN_STAGES.map(stage => {
        const at = open.filter(p => p.stage === stage)
        return { stage, count: at.length, valuePence: at.reduce((n, p) => n + p.estimated_value_pence, 0) }
      }),
      followUpsDue: open.filter(p => p.next_follow_up_on && p.next_follow_up_on <= today).length,
    },
    affiliate: earnings.length
      ? { value: Array.from(byCurrency, ([c, v]) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: c }).format(v)).join(' + '), note: `Amazon reports imported for the last 30 days, to ${newest}` }
      : { value: null, note: 'No Amazon earnings report imported for the last 30 days (Admin, Affiliate Products)' },
    adRevenue: { value: null, note: 'Not available here: Google AdSense isn’t connected. See the AdSense dashboard' },
    inventory: slotAvailability(placed, today, AD_PLACEMENTS),
    newsletterIssuesBooked: issues.map(i => i.newsletter_issue_on),
  }
}
