import type { SupabaseClient } from '@supabase/supabase-js'
import { getAllPosts } from '@/lib/blog'
import { addDays, dateRange, ukDate } from '../dates'
import { readAll } from '../store'
import { SourceError, type CollectorResult, type DailyRow } from '../types'

// Sources that already live in our own database (or content folder). They are
// recomputed in full each run, so late changes (refunds, a lead's status) are
// picked up. Days run from each feature's launch to yesterday (UK): inside that
// range an absent event is a real zero, outside it nothing is written.

const LAUNCH = {
  affiliate_clicks: '2026-09-30', // first full day after the link system shipped
  leads: '2026-09-23',
  shop: '2026-10-26',
  subscribers: '2026-10-01',
}

interface Event { at: string; value?: number; dimensions?: string[] }

export function tallyDaily(metric: string, events: Event[], from: string, to: string): DailyRow[] {
  const counts = new Map<string, number>(dateRange(from, to).map(d => [`${d}|`, 0]))
  for (const e of events) {
    const date = e.at.length === 10 ? e.at : ukDate(e.at)
    if (date < from || date > to) continue
    for (const dim of ['', ...(e.dimensions ?? [])]) {
      const k = `${date}|${dim}`
      counts.set(k, (counts.get(k) ?? 0) + (e.value ?? 1))
    }
  }
  return Array.from(counts, ([k, value]) => ({ metric, date: k.slice(0, 10), dimension: k.slice(11), value }))
}

const covered = (daily: DailyRow[], from: string, to: string, extra: Partial<CollectorResult> = {}): CollectorResult =>
  ({ daily, range: { from, to }, dataFrom: from, dataThrough: to, ...extra })

export async function collectAffiliateClicks(now: Date, db: SupabaseClient): Promise<CollectorResult> {
  const rows = await readAll<{ created_at: string; provider: string; marketplace: string | null; page_path: string }>(
    () => db.from('affiliate_clicks').select('created_at, provider, marketplace, page_path').order('id'))
  const to = addDays(ukDate(now), -1)
  return covered(tallyDaily('clicks', rows.map(r => ({
    at: r.created_at,
    dimensions: [`page:${r.page_path}`, `store:${r.provider} / ${r.marketplace ?? 'store not recorded'}`],
  })), LAUNCH.affiliate_clicks, to), LAUNCH.affiliate_clicks, to)
}

const PAID_INTEREST = new Set(['featured', 'newsletter', 'package', 'site_sponsor', 'not_sure'])
const QUALIFIED_STATUS = new Set(['contacted', 'quoted', 'won', 'completed'])

/** Interested in paid promotion, and taken forward by us. Free listings never count. */
export function isQualifiedLead(e: { package_interest: string; status: string }): boolean {
  return PAID_INTEREST.has(e.package_interest) && QUALIFIED_STATUS.has(e.status)
}

export async function collectLeads(now: Date, db: SupabaseClient): Promise<CollectorResult> {
  const rows = await readAll<{ created_at: string; package_interest: string; status: string }>(
    () => db.from('podcast_promotion_enquiries').select('created_at, package_interest, status').order('id'))
  const to = addDays(ukDate(now), -1)
  const tally = (metric: string, keep: (r: (typeof rows)[number]) => boolean) =>
    tallyDaily(metric, rows.filter(keep).map(r => ({ at: r.created_at })), LAUNCH.leads, to)
  return covered([...tally('enquiries', () => true), ...tally('qualified', isQualifiedLead)], LAUNCH.leads, to, {
    detail: { awaiting_review: rows.filter(r => r.status === 'new').length },
  })
}

export interface RefundEvent { order_id: string; created_at: string; type: string; message: string }

/**
 * Dated refunds from the order log. Webhook entries ("Refunded 500 of 1703
 * pence") are cumulative; admin ones ("Refunded 500p (Stripe refund …)") are
 * single amounts.
 */
export function refundMovements(events: RefundEvent[]): { order_id: string; at: string; pence: number }[] {
  const running = new Map<string, number>()
  const out: { order_id: string; at: string; pence: number }[] = []
  for (const e of [...events].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    const amount = Number(e.message.match(/^Refunded (\d+)/)?.[1])
    if (!Number.isFinite(amount)) continue
    const before = running.get(e.order_id) ?? 0
    const pence = e.type === 'stripe.refunded' ? amount - before : amount
    if (pence === 0) continue
    running.set(e.order_id, before + pence)
    out.push({ order_id: e.order_id, at: e.created_at, pence })
  }
  return out
}

interface Order {
  id: string; paid_at: string | null; payment_status: string; currency: string
  total_pence: number; refunded_pence: number; stripe_checkout_session_id: string | null
}

export function shopResult(orders: Order[], events: RefundEvent[], to: string): CollectorResult {
  const paid = orders.filter(o => o.paid_at && ['paid', 'partially_refunded', 'refunded'].includes(o.payment_status))
  // Stripe test-mode checkouts are not money.
  const live = paid.filter(o => o.stripe_checkout_session_id?.startsWith('cs_live_'))
  const gbp = live.filter(o => o.currency.toLowerCase() === 'gbp')
  const ids = new Set(gbp.map(o => o.id))
  const refunds = refundMovements(events.filter(e => ids.has(e.order_id)))

  const warnings: string[] = []
  if (live.length > gbp.length) warnings.push(`${live.length - gbp.length} order(s) in other currencies are excluded from the GBP totals`)
  for (const o of gbp) {
    const logged = refunds.filter(r => r.order_id === o.id).reduce((n, r) => n + r.pence, 0)
    if (logged !== o.refunded_pence) { warnings.push('Refund log does not reconcile with the refunded total on at least one order'); break }
  }
  const from = LAUNCH.shop
  return covered([
    ...tallyDaily('gross_receipts_pence', gbp.map(o => ({ at: o.paid_at!, value: o.total_pence })), from, to),
    ...tallyDaily('paid_orders', gbp.map(o => ({ at: o.paid_at! })), from, to),
    ...tallyDaily('refunds_pence', refunds.map(r => ({ at: r.at, value: r.pence })), from, to),
  ], from, to, { warnings, detail: { test_mode_orders_excluded: paid.length - live.length } })
}

export async function collectShop(now: Date, db: SupabaseClient): Promise<CollectorResult> {
  const orders = await readAll<Order>(() => db.from('shop_orders')
    .select('id, paid_at, payment_status, currency, total_pence, refunded_pence, stripe_checkout_session_id').order('id'))
  const events = await readAll<RefundEvent>(() => db.from('shop_events')
    .select('order_id, created_at, type, message').in('type', ['stripe.refunded', 'admin.refund']).order('id'))
  return shopResult(orders, events, addDays(ukDate(now), -1))
}

export async function collectContent(now: Date, db: SupabaseClient): Promise<CollectorResult> {
  const to = addDays(ukDate(now), -1)
  const from = addDays(to, -400)
  const posts = getAllPosts().filter(p => /^\d{4}-\d{2}-\d{2}/.test(String(p.date)))
  if (!posts.length) throw new SourceError('invalid_response', 'No dated articles were found in the content folder')
  const podcasts = await readAll<{ created_at: string }>(
    () => db.from('podcasts').select('created_at').eq('is_published', true).order('id'))
  const recent = posts.filter(p => p.date.slice(0, 10) <= to && p.date.slice(0, 10) >= addDays(to, -55))
  return covered([
    ...tallyDaily('articles', posts.map(p => ({ at: p.date.slice(0, 10) })), from, to),
    ...tallyDaily('podcast_profiles', podcasts.map(p => ({ at: p.created_at })), from, to),
  ], from, to, {
    detail: { recent: recent.slice(0, 60).map(p => ({ date: p.date.slice(0, 10), title: p.title, path: `/blog/${p.slug}` })) },
  })
}

export async function collectSubscribers(now: Date, db: SupabaseClient): Promise<CollectorResult> {
  const rows = await readAll<{ status: string; confirmed_at: string | null; unsubscribed_at: string | null }>(
    () => db.from('newsletter_subscribers').select('status, confirmed_at, unsubscribed_at').order('id'))
  const today = ukDate(now)
  const to = addDays(today, -1)
  const from = LAUNCH.subscribers
  const result = covered([
    ...tallyDaily('confirmed', rows.filter(r => r.confirmed_at).map(r => ({ at: r.confirmed_at! })), from, to),
    ...tallyDaily('unsubscribed', rows.filter(r => r.unsubscribed_at).map(r => ({ at: r.unsubscribed_at! })), from, to),
    // Point-in-time counts: only today's is knowable, so history builds up day by day.
    { metric: 'active', date: today, value: rows.filter(r => r.status === 'active').length },
    { metric: 'pending', date: today, value: rows.filter(r => r.status === 'pending').length },
  ], from, to)
  return result
}

export async function collectCommissions(_now: Date, db: SupabaseClient): Promise<CollectorResult> {
  const { data, error } = await db.from('affiliate_earnings').select('report_date, earnings, currency').order('report_date').limit(1000)
  if (error && !['PGRST205', '42P01'].includes(error.code)) throw new SourceError('database', error.message)
  if (!data?.length) {
    throw new SourceError('unavailable', 'No permitted automatic earnings feed. Amazon offers Associates no open reporting API, and no official report has been delivered')
  }
  const rows = data.length < 1000 ? data : await readAll<(typeof data)[number]>(
    () => db.from('affiliate_earnings').select('report_date, earnings, currency').order('id'))
  const dates = rows.map(r => r.report_date as string).sort()
  const sums = new Map<string, number>()
  for (const r of rows) {
    const k = `${r.report_date}|currency:${r.currency}`
    sums.set(k, (sums.get(k) ?? 0) + Number(r.earnings))
  }
  return covered(Array.from(sums, ([k, value]) => ({
    metric: 'accrued', date: k.slice(0, 10), dimension: k.slice(11), value,
  })), dates[0], dates[dates.length - 1])
}
