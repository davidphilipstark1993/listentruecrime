import type { SupabaseClient } from '@supabase/supabase-js'
import { addDays, dateRange, ukDate } from './dates'
import { mustRead } from './store'

// First-party page counts (source 'site_views', written live by
// /api/analytics/pageview, not by the daily sync). Read separately from the
// main report because the per-page rows would otherwise swamp it.

export const SITE_VIEWS_SOURCE = 'site_views'

export interface SiteViewsSummary {
  today: string
  /** First day with any count, or null if nothing has been recorded yet. */
  since: string | null
  days: { date: string; value: number }[]
  totals: { today: number; yesterday: number; d7: number; prev7: number; d28: number; prev28: number }
  top: { key: string; value: number }[]
}

/** Sums daily totals into the windows shown on /admin/growth. Today is partial, so windows end yesterday. Pure, for tests. */
export function summariseSiteViews(rows: { date: string; value: number }[], today: string) {
  const byDate = new Map(rows.map(r => [r.date, Number(r.value)]))
  const sum = (from: string, to: string) => dateRange(from, to).reduce((t, d) => t + (byDate.get(d) ?? 0), 0)
  const y = addDays(today, -1)
  return {
    today: byDate.get(today) ?? 0,
    yesterday: byDate.get(y) ?? 0,
    d7: sum(addDays(y, -6), y),
    prev7: sum(addDays(y, -13), addDays(y, -7)),
    d28: sum(addDays(y, -27), y),
    prev28: sum(addDays(y, -55), addDays(y, -28)),
  }
}

export async function loadSiteViews(db: SupabaseClient, now: Date, topDays: 7 | 28): Promise<SiteViewsSummary> {
  const today = ukDate(now)
  const yesterday = addDays(today, -1)
  const [rows, first, top] = await Promise.all([
    mustRead<{ date: string; value: number }[]>(db.from('growth_daily').select('date, value')
      .eq('source', SITE_VIEWS_SOURCE).eq('metric', 'pageviews').eq('dimension', '')
      .gte('date', addDays(today, -56)).order('date')),
    mustRead<{ date: string }[]>(db.from('growth_daily').select('date')
      .eq('source', SITE_VIEWS_SOURCE).eq('metric', 'pageviews').eq('dimension', '').order('date').limit(1)),
    mustRead<{ page_path: string; pageviews: number }[]>(db.rpc('site_views_top_pages', {
      p_from: addDays(yesterday, -(topDays - 1)), p_to: yesterday, p_limit: 20,
    })),
  ])
  const days = rows.map(r => ({ date: r.date, value: Number(r.value) }))
  return {
    today,
    since: first[0]?.date ?? null,
    days,
    totals: summariseSiteViews(days, today),
    top: top.map(t => ({ key: t.page_path, value: Number(t.pageviews) })),
  }
}
