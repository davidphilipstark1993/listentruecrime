import type { SupabaseClient } from '@supabase/supabase-js'
import { BASE } from '@/lib/seo/config'
import { addDays as addDaysG, ukDate } from '@/lib/growth/dates'
import { loadSiteViews } from '@/lib/growth/site-views'
import { STAGE_LABEL, type Stage } from '@/lib/crm/prospects'
import { formatDay, formatPence } from '@/lib/promotion/campaigns'
import { loadRevenue, type RevenueReport } from '@/lib/promotion/revenue'

// The Monday report. Every line is read from the database when it is sent. A
// section that can't be read says so; nothing is estimated or typed in.

export const NEWSLETTER_TARGET = { subscribers: 600, by: '2027-03-31' }

interface Newsletter { active: number | null; joined7: number | null; left7: number | null; last: { issue: number; date: string; delivered: number | null; opens: number | null; clicks: number | null } | null }
interface Traffic { views7: number; prev7: number; since: string | null; top: { key: string; value: number }[] }
export interface WeeklyReport {
  weekStart: string
  weekEnd: string
  revenue: RevenueReport | null
  enquiries: { podcast_name: string; package_interest: string }[] | null
  traffic: Traffic | null
  google: { clicks: number; impressions: number; from: string; to: string } | null
  newsletter: Newsletter | null
  affiliateClicks: number | null
  merged: string[] | null
  problems: string[]
}

async function attempt<T>(what: string, problems: string[], fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn()
  } catch (err) {
    problems.push(`${what} could not be read: ${err instanceof Error ? err.message : 'unknown error'}`)
    return null
  }
}

const must = <T>(r: { data: T | null; error: { message: string } | null }): T => {
  if (r.error) throw new Error(r.error.message)
  return r.data as T
}
const mustCount = (r: { count: number | null; error: { message: string } | null }): number => {
  if (r.error || r.count === null) throw new Error(r.error?.message ?? 'no count')
  return r.count
}

/** Covers the seven full days before `now`. Run on a Monday, that is Monday to Sunday. */
export async function buildWeeklyReport(db: SupabaseClient, now = new Date(), fetchMerged: (from: string) => Promise<string[]> = mergedPullRequests): Promise<WeeklyReport> {
  const weekEnd = addDaysG(ukDate(now), -1)
  const weekStart = addDaysG(weekEnd, -6)
  const from = `${weekStart}T00:00:00Z`
  const to = `${addDaysG(weekEnd, 1)}T00:00:00Z`
  const problems: string[] = []
  const inWeek = (q: any, column = 'created_at') => q.gte(column, from).lt(column, to)

  const [revenue, enquiries, traffic, google, newsletter, affiliateClicks, merged] = await Promise.all([
    attempt('Revenue', problems, () => loadRevenue(db, now)),
    attempt('Enquiries', problems, async () => must<{ podcast_name: string; package_interest: string }[]>(await inWeek(db.from('podcast_promotion_enquiries').select('podcast_name, package_interest')).neq('package_interest', 'free_listing'))),
    attempt('Page views', problems, async () => {
      const v = await loadSiteViews(db, now, 7)
      return { views7: v.totals.d7, prev7: v.totals.prev7, since: v.since, top: v.top.slice(0, 5) }
    }),
    attempt('Google search figures', problems, async () => {
      const rows = must<{ date: string; metric: string; value: number }[]>(await db.from('growth_daily').select('date, metric, value').eq('source', 'gsc').eq('dimension', '').in('metric', ['clicks', 'impressions']).order('date', { ascending: false }).limit(14))
      if (!rows.length) return null
      const sum = (m: string) => rows.filter(r => r.metric === m).reduce((n, r) => n + Number(r.value), 0)
      return { clicks: sum('clicks'), impressions: sum('impressions'), from: rows[rows.length - 1].date, to: rows[0].date }
    }),
    attempt('Newsletter figures', problems, async (): Promise<Newsletter> => {
      const [active, joined7, left7, issues] = await Promise.all([
        db.from('newsletter_subscribers').select('id', { count: 'exact', head: true }).eq('status', 'active'),
        inWeek(db.from('newsletter_subscribers').select('id', { count: 'exact', head: true }).eq('status', 'active'), 'confirmed_at'),
        inWeek(db.from('newsletter_subscribers').select('id', { count: 'exact', head: true }), 'unsubscribed_at'),
        db.from('newsletters').select('issue_number, publication_date').eq('status', 'sent').order('publication_date', { ascending: false }).limit(1),
      ])
      const issue = must<{ issue_number: number; publication_date: string }[]>(issues)[0]
      const stats = issue ? must<{ metric: string; value: number }[]>(await db.from('growth_daily').select('metric, value').eq('source', 'newsletter').eq('dimension', '').eq('date', issue.publication_date)) : []
      const stat = (m: string) => { const r = stats.find(s => s.metric === m); return r ? Number(r.value) : null }
      return {
        active: mustCount(active), joined7: mustCount(joined7), left7: mustCount(left7),
        last: issue ? { issue: issue.issue_number, date: issue.publication_date, delivered: stat('delivered') || null, opens: stat('delivered') ? stat('unique_opens') : null, clicks: stat('delivered') ? stat('unique_clicks') : null } : null,
      }
    }),
    attempt('Affiliate clicks', problems, async () => mustCount(await inWeek(db.from('affiliate_clicks').select('id', { count: 'exact', head: true })))),
    attempt('Completed development work', problems, () => fetchMerged(weekStart)),
  ])
  problems.push(...(await operationalProblems(db, now, revenue).catch(err => [`Problem checks failed: ${err instanceof Error ? err.message : 'unknown error'}`])))
  return { weekStart, weekEnd, revenue, enquiries, traffic, google, newsletter, affiliateClicks, merged, problems }
}

/** Things that need a person, for the report, the dashboard and Grok. */
export async function operationalProblems(db: SupabaseClient, now: Date, revenue: RevenueReport | null): Promise<string[]> {
  const today = ukDate(now)
  const out: string[] = []
  const [waiting, failedEvents, sources, issue] = await Promise.all([
    db.from('promotion_campaigns').select('name, requested_start_on').eq('status', 'booked'),
    db.from('stripe_events').select('event_id, type').is('processed_at', null).lt('received_at', new Date(now.getTime() - 3_600_000).toISOString()).limit(20),
    db.from('growth_sources').select('source, status, error'),
    db.from('newsletters').select('issue_number, publication_date, status').gte('publication_date', today).neq('status', 'sent').order('publication_date').limit(1),
  ])
  for (const c of must<{ name: string; requested_start_on: string | null }[]>(waiting)) out.push(`${c.name} has paid and is waiting to be launched${c.requested_start_on ? ` (asked for ${formatDay(c.requested_start_on)})` : ''}`)
  const stuck = must<{ event_id: string; type: string }[]>(failedEvents)
  if (stuck.length) out.push(`${stuck.length} Stripe ${stuck.length === 1 ? 'event has' : 'events have'} not been processed (${Array.from(new Set(stuck.map(e => e.type))).join(', ')})`)
  for (const s of must<{ source: string; status: string }[]>(sources)) {
    if (s.status === 'failed') out.push(`The daily ${s.source} sync is failing (see Growth)`)
    if (s.status === 'not_configured') out.push(`${s.source} is not connected (see Growth)`)
  }
  const next = must<{ issue_number: number; publication_date: string; status: string }[]>(issue)[0]
  if (!next) out.push('No newsletter has been started for this Sunday')
  else if (next.status !== 'approved') out.push(`Newsletter issue ${next.issue_number} (${formatDay(next.publication_date)}) is not approved yet`)
  for (const o of revenue?.outstanding ?? []) out.push(`${o.name}: ${o.reason.toLowerCase()} (${formatPence(o.pence)})`)
  if (revenue?.pipeline.followUpsDue) out.push(`${revenue.pipeline.followUpsDue} sales follow-up${revenue.pipeline.followUpsDue === 1 ? ' is' : 's are'} due`)
  return out
}

/** Titles of merged pull requests. The repository is public, so this needs no key. */
async function mergedPullRequests(from: string): Promise<string[]> {
  const { VERCEL_GIT_REPO_OWNER: owner, VERCEL_GIT_REPO_SLUG: repo } = process.env
  if (!owner || !repo) throw new Error('the repository isn’t known outside production')
  const q = encodeURIComponent(`repo:${owner}/${repo} is:pr is:merged merged:>=${from}`)
  const res = await fetch(`https://api.github.com/search/issues?q=${q}&per_page=50`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'listentruecrime-report' }, signal: AbortSignal.timeout(10_000) })
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`)
  return ((await res.json()).items as { number: number; title: string }[]).map(i => `${i.title} (#${i.number})`)
}

const NA = 'not available'
const n = (v: number | null | undefined) => (v === null || v === undefined ? NA : v.toLocaleString('en-GB'))
const list = (items: string[], none: string) => (items.length ? items.map(i => `- ${i}`) : [`- ${none}`])

export function weeklyReportText(r: WeeklyReport): string {
  const rev = r.revenue
  const lines: string[] = [`Listen True Crime, week of ${formatDay(r.weekStart)} to ${formatDay(r.weekEnd)}`, '']
  lines.push('REVENUE')
  if (!rev) lines.push('- Not available: see Problems')
  else {
    lines.push(
      `- MRR: ${formatPence(rev.mrrPence)} of ${formatPence(100_000)} (${rev.targetPercent}%)`,
      ...(rev.nextMilestone ? [`- Next milestone: ${formatPence(rev.nextMilestone.pence)} by ${formatDay(rev.nextMilestone.by)}, ${rev.nextMilestone.shortfallPence ? `${formatPence(rev.nextMilestone.shortfallPence)} to go` : 'reached'}`] : []),
      ...(rev.nextMrrPence !== rev.mrrPence ? [`- MRR after intro prices and booked cancellations: ${formatPence(rev.nextMrrPence)}`] : []),
      `- Collected in the last 7 days: ${formatPence(rev.collected.last7)}`,
      `- Collected this month: ${formatPence(rev.collected.month)}, of which one-off ${formatPence(rev.oneOffMonthPence)}`,
      `- New customers: ${rev.newCustomers7.join(', ') || 'none'}`,
      `- Lost customers: ${rev.lostCustomers7.join(', ') || 'none'}`,
    )
  }
  lines.push('', 'SALES')
  lines.push(r.enquiries ? `- New paid-promotion enquiries: ${r.enquiries.length}${r.enquiries.length ? ` (${r.enquiries.map(e => e.podcast_name).join(', ')})` : ''}` : `- New enquiries: ${NA}`)
  if (rev) {
    lines.push(`- Open pipeline: ${rev.pipeline.openCount} worth ${formatPence(rev.pipeline.valuePence)} (estimates, not revenue)`)
    for (const s of rev.pipeline.byStage) if (s.count) lines.push(`  ${STAGE_LABEL[s.stage as Stage]}: ${s.count}, ${formatPence(s.valuePence)}`)
  }
  lines.push('', 'TRAFFIC')
  if (r.traffic) {
    lines.push(`- Page views: ${n(r.traffic.views7)} (previous 7 days: ${r.traffic.since && r.traffic.since < addDaysG(r.weekStart, -7) ? n(r.traffic.prev7) : 'not a full week of data'})`)
    for (const p of r.traffic.top) lines.push(`  ${p.key}: ${n(p.value)}`)
  } else lines.push(`- Page views: ${NA}`)
  lines.push(r.google ? `- Google search, ${formatDay(r.google.from)} to ${formatDay(r.google.to)}: ${n(r.google.clicks)} clicks, ${n(r.google.impressions)} impressions` : `- Google search: ${NA}. Search Console is not connected`)
  lines.push('', 'NEWSLETTER')
  if (r.newsletter) {
    const w = r.newsletter
    lines.push(`- Active subscribers: ${n(w.active)} (target ${NEWSLETTER_TARGET.subscribers} by ${formatDay(NEWSLETTER_TARGET.by)})`, `- Joined: ${n(w.joined7)}. Left or bounced: ${n(w.left7)}`)
    if (w.last) lines.push(`- Last issue, ${w.last.issue} on ${formatDay(w.last.date)}: ${n(w.last.delivered)} delivered, ${n(w.last.opens)} opened, ${n(w.last.clicks)} clicked`)
  } else lines.push(`- ${NA}`)
  lines.push('', 'AFFILIATE AND ADVERTISING')
  lines.push(`- Affiliate clicks: ${n(r.affiliateClicks)}`)
  if (rev) lines.push(`- Affiliate earnings: ${rev.affiliate.value ?? NA}. ${rev.affiliate.note}`, `- Google ad revenue: ${rev.adRevenue.value ?? NA}. ${rev.adRevenue.note}`)
  lines.push('', 'DEVELOPMENT COMPLETED', ...(r.merged ? list(r.merged, 'Nothing merged') : [`- ${NA}`]))
  lines.push('', 'PROBLEMS AND THINGS TO DO', ...list(r.problems, 'None found'))
  lines.push('', `Dashboard: ${BASE}/admin/revenue`)
  return lines.join('\n')
}
