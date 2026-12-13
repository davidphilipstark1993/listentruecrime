import type { SupabaseClient } from '@supabase/supabase-js'
import { sanitizeEnv } from '@/lib/utils'
import { addDays, ukDate } from '../dates'
import { fetchJson } from '../http'
import { readAll } from '../store'
import { SourceError, type CollectorResult, type DailyRow } from '../types'

// The SendGrid account is shared with other sites, so account-wide statistics
// would be wrong. Every issue is sent with the category `newsletter-<issue id>`
// (lib/email/sendgrid-campaign.ts); only categories of issues in our own
// database are counted.

const METRICS = ['delivered', 'unique_clicks', 'clicks', 'unique_opens', 'bounces', 'unsubscribes'] as const
export interface CategoryDay { date: string; stats: { name: string; metrics: Record<string, number> }[] }

export function dailyFromCategories(days: CategoryDay[], allowed: Set<string>, through: string): DailyRow[] {
  const sums = new Map<string, number>()
  for (const day of days) {
    if (day.date > through) continue
    for (const metric of METRICS) {
      const k = `${day.date}|${metric}`
      sums.set(k, (sums.get(k) ?? 0) + day.stats.filter(s => allowed.has(s.name)).reduce((n, s) => n + (s.metrics[metric] ?? 0), 0))
    }
  }
  return Array.from(sums, ([k, value]) => ({ date: k.slice(0, 10), metric: k.slice(11), value }))
}

export async function collectNewsletter(now: Date, db: SupabaseClient): Promise<CollectorResult> {
  if (!process.env.SENDGRID_API_KEY) throw new SourceError('not_configured', 'SENDGRID_API_KEY is not set')
  const headers = { Authorization: `Bearer ${sanitizeEnv(process.env.SENDGRID_API_KEY)}` }
  const issues = await readAll<{ id: string; sent_at: string }>(
    () => db.from('newsletters').select('id, sent_at').not('sent_at', 'is', null).order('sent_at').order('id'))
  if (!issues.length) throw new SourceError('unavailable', 'No newsletter issue has been sent yet')

  const to = addDays(ukDate(now), -1)
  const firstSent = ukDate(issues[0].sent_at)
  const oldestKept = addDays(to, -365) // SendGrid keeps category statistics for 13 months
  const from = firstSent > oldestKept ? firstSent : oldestKept
  // SendGrid refuses a request naming a category it has never seen (an issue
  // that went out through Resend), so ask only for the ones it knows.
  const known = new Set<string>()
  for (let offset = 0; ; offset += 100) {
    const page = await fetchJson<{ category: string }[]>(`https://api.sendgrid.com/v3/categories?limit=100&offset=${offset}`, { headers }, { source: 'newsletter' })
    page.forEach(c => known.add(c.category))
    if (page.length < 100) break
  }
  const names = issues.map(i => `newsletter-${i.id}`).filter(n => known.has(n))
  if (!names.length) throw new SourceError('invalid_response', 'SendGrid holds no statistics category for any sent issue')
  const days: CategoryDay[] = []
  for (let i = 0; i < names.length; i += 10) { // API maximum per request
    const qs = new URLSearchParams({ start_date: from, end_date: to, aggregated_by: 'day' })
    names.slice(i, i + 10).forEach(n => qs.append('categories', n))
    days.push(...await fetchJson<CategoryDay[]>(`https://api.sendgrid.com/v3/categories/stats?${qs}`, { headers }, { source: 'newsletter' }))
  }

  const withStats = new Set(days.flatMap(d => d.stats.filter(s => (s.metrics.requests ?? 0) > 0).map(s => s.name)))
  const missing = issues.filter(i => ukDate(i.sent_at) >= from && ukDate(i.sent_at) <= to && !withStats.has(`newsletter-${i.id}`))
  const warnings: string[] = []
  const recentMissing = missing.filter(i => ukDate(i.sent_at) >= addDays(to, -55))
  if (recentMissing.length) warnings.push(`${recentMissing.length} issue(s) sent in the last 56 days have no SendGrid statistics, so deliveries are understated`)

  const group = process.env.SENDGRID_UNSUBSCRIBE_GROUP_ID ? sanitizeEnv(process.env.SENDGRID_UNSUBSCRIBE_GROUP_ID) : ''
  const detail: Record<string, unknown> = { issues_counted: withStats.size, issues_without_stats: missing.length }
  if (/^\d+$/.test(group)) {
    const suppressed = new Set((await fetchJson<string[]>(
      `https://api.sendgrid.com/v3/asm/groups/${group}/suppressions`, { headers }, { source: 'newsletter' })).map(e => e.toLowerCase()))
    const active = await readAll<{ email: string }>(() => db.from('newsletter_subscribers').select('email').eq('status', 'active').order('id'))
    // Only the count leaves this function.
    const still = active.filter(a => suppressed.has(a.email.toLowerCase())).length
    detail.active_but_unsubscribed_in_sendgrid = still
    if (still) warnings.push(`${still} subscriber(s) counted as active have unsubscribed in SendGrid`)
  }
  return {
    daily: dailyFromCategories(days, new Set(names), to), range: { from, to }, dataFrom: from, dataThrough: to, warnings, detail,
  }
}
