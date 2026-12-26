import type { SupabaseClient } from '@supabase/supabase-js'
import { addDays, dateRange, ukDate } from '@/lib/growth/dates'
import { formatDay } from '@/lib/promotion/campaigns'

// The audience figures we publish to advertisers. Everything here is counted
// from our own records when the page is built, or is a dated export. Never type
// a figure in by hand: if one can't be read, it is left out.

/** Google Search Console, "Web", 28-day export. Replace the whole object when a new export is taken. */
export const SEARCH_SNAPSHOT = {
  from: '2026-11-27',
  to: '2026-12-24',
  clicks: 644,
  impressions: 58_844,
  topCountries: [
    { name: 'United States', clicks: 299 },
    { name: 'United Kingdom', clicks: 79 },
    { name: 'Ireland', clicks: 51 },
    { name: 'Australia', clicks: 46 },
    { name: 'Canada', clicks: 36 },
  ],
} as const

export interface AudienceFigures {
  asOf: string
  podcasts: number | null
  subscribers: number | null
  /** Unique opens ÷ emails delivered over the last `issues` issues. */
  openRate: { percent: number; issues: number; from: string; to: string } | null
  /** Page views over the last `days` full days, at most 28. */
  pageviews: { total: number; days: number; from: string; to: string } | null
}

type Daily = { date: string; metric: string; value: number }

/** Newest four issues with a delivery count. Opens are only counted against emails that arrived. */
export function openRateOf(rows: Daily[]): AudienceFigures['openRate'] {
  const byDate = new Map<string, { delivered?: number; opens?: number }>()
  for (const r of rows) {
    const issue = byDate.get(r.date) ?? {}
    if (r.metric === 'delivered') issue.delivered = Number(r.value)
    if (r.metric === 'unique_opens') issue.opens = Number(r.value)
    byDate.set(r.date, issue)
  }
  const issues = Array.from(byDate, ([date, i]) => ({ date, ...i }))
    .filter((i): i is { date: string; delivered: number; opens: number } => Boolean(i.delivered) && i.opens !== undefined)
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)
  if (!issues.length) return null
  const sum = (k: 'delivered' | 'opens') => issues.reduce((n, i) => n + i[k], 0)
  return { percent: Math.round((sum('opens') / sum('delivered')) * 100), issues: issues.length, from: issues[issues.length - 1].date, to: issues[0].date }
}

/** Full days only: not today, and not the day counting began. */
export function pageviewsOf(rows: { date: string; value: number }[], since: string | null, today: string): AudienceFigures['pageviews'] {
  if (!since) return null
  const to = addDays(today, -1)
  const earliest = addDays(since, 1)
  const from = addDays(to, -27) > earliest ? addDays(to, -27) : earliest
  if (from > to) return null
  const total = rows.filter(r => r.date >= from && r.date <= to).reduce((n, r) => n + Number(r.value), 0)
  return { total, days: dateRange(from, to).length, from, to }
}

export async function loadAudience(db: SupabaseClient, now = new Date()): Promise<AudienceFigures> {
  const today = ukDate(now)
  const views = () => db.from('growth_daily').select('date, value').eq('source', 'site_views').eq('metric', 'pageviews').eq('dimension', '')
  const safe = async <T>(q: PromiseLike<T & { error: unknown }>): Promise<T | null> => {
    try {
      const r = await q
      return r.error ? null : r
    } catch {
      return null
    }
  }
  const [podcasts, subscribers, news, daily, first] = await Promise.all([
    safe(db.from('podcasts').select('id', { count: 'exact', head: true }).eq('is_published', true)),
    safe(db.from('newsletter_subscribers').select('id', { count: 'exact', head: true }).eq('status', 'active')),
    safe(db.from('growth_daily').select('date, metric, value').eq('source', 'newsletter').eq('dimension', '')
      .in('metric', ['delivered', 'unique_opens']).gt('value', 0).order('date', { ascending: false }).limit(8)),
    safe(views().gte('date', addDays(today, -28))),
    safe(views().order('date').limit(1)),
  ])
  return {
    asOf: today,
    podcasts: podcasts?.count || null,
    subscribers: subscribers?.count || null,
    openRate: openRateOf((news?.data ?? []) as Daily[]),
    pageviews: pageviewsOf((daily?.data ?? []) as { date: string; value: number }[], (first?.data?.[0]?.date as string) ?? null, today),
  }
}

export interface Stat { figure: string; label: string; source: string }

/** The figures as shown to advertisers, each with where and when it was counted. */
export function audienceStats(a: AudienceFigures): Stat[] {
  const n = (v: number) => v.toLocaleString('en-GB')
  const us = Math.round((SEARCH_SNAPSHOT.topCountries[0].clicks / SEARCH_SNAPSHOT.clicks) * 100)
  return [
    a.pageviews && { figure: n(a.pageviews.total), label: `page views in ${a.pageviews.days === 1 ? 'one day' : `${a.pageviews.days} days`}`, source: `Our own cookie-free count, crawlers excluded, ${formatDay(a.pageviews.from)} to ${formatDay(a.pageviews.to)}` },
    { figure: n(SEARCH_SNAPSHOT.impressions), label: 'appearances in Google search in 28 days', source: `Google Search Console, ${formatDay(SEARCH_SNAPSHOT.from)} to ${formatDay(SEARCH_SNAPSHOT.to)}` },
    { figure: `${us}%`, label: 'of visits from Google come from the United States', source: `Google Search Console clicks, ${formatDay(SEARCH_SNAPSHOT.from)} to ${formatDay(SEARCH_SNAPSHOT.to)}` },
    a.subscribers && { figure: n(a.subscribers), label: 'opted-in Sunday newsletter subscribers', source: `Active subscribers, ${formatDay(a.asOf)}` },
    a.openRate && { figure: `${a.openRate.percent}%`, label: 'average newsletter open rate', source: `Unique opens of delivered emails, last ${a.openRate.issues} issues to ${formatDay(a.openRate.to)}. Some email apps open messages automatically, which raises this figure` },
    a.podcasts && { figure: n(a.podcasts), label: 'true crime podcasts in our directory', source: `Published listings, ${formatDay(a.asOf)}` },
  ].filter((s): s is Stat => Boolean(s))
}
