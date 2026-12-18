import type { SupabaseClient } from '@supabase/supabase-js'
import { completedWeeks, ukDate, type Window } from './dates'
import { FLOWS, indexDaily, ratio, sumDimension, sumWindow, type DailyRecord } from './metrics'
import { loadSources, mustRead, mustWrite, readAll } from './store'
import type { CollectorResult, SourceRow } from './types'

export interface WeeklyPayload {
  metrics: Record<string, Record<string, number | null>>
  breakdowns: Record<string, { key: string; value: number; impressions?: number; position?: number }[]>
  /** Why a source has nulls, or may still change. */
  gaps: Record<string, string>
}

interface TopRow { window_key: string; dimension: string; key: string; clicks: number; impressions: number; position: number }

export function buildWeek(w: Window, daily: DailyRecord[], top: TopRow[], sources: SourceRow[]): { status: 'provisional' | 'complete'; payload: WeeklyPayload } {
  const index = indexDaily(daily)
  const bySource = new Map(sources.map(s => [s.source, s]))
  const payload: WeeklyPayload = { metrics: {}, breakdowns: {}, gaps: {} }
  let complete = true

  for (const [source, metrics] of Object.entries(FLOWS)) {
    const row = bySource.get(source)
    payload.metrics[source] = Object.fromEntries(metrics.map(m => [m, sumWindow(index, source, m, w).value]))
    if (!row || row.status === 'not_configured' || row.status === 'unavailable') {
      payload.gaps[source] = row?.error ?? 'Not synced yet'
    } else if (!row.data_through || row.data_through < w.end) {
      payload.gaps[source] = `Data held to ${row.data_through ?? 'no date'} only`
      complete = false
    } else if (row.data_from && row.data_from > w.start) {
      payload.gaps[source] = `No data before ${row.data_from}`
    }
  }
  const { clicks, impressions, position_weight } = payload.metrics.gsc
  payload.metrics.gsc = { clicks, impressions, ctr: ratio(clicks, impressions), position: ratio(position_weight, impressions) }
  payload.metrics.subscribers.active = index.get(`subscribers|active|${w.end}|`) ?? null

  const dims: [string, string, string, string][] = [
    ['affiliate_clicks_by_page', 'affiliate_clicks', 'clicks', 'page:'],
    ['affiliate_clicks_by_store', 'affiliate_clicks', 'clicks', 'store:'],
    ['eligible_page_views', 'ga4', 'eligible_page_views', 'page:'],
    ['accrued_commission_by_currency', 'commissions', 'accrued', 'currency:'],
  ]
  for (const [name, source, metric, prefix] of dims) {
    payload.breakdowns[name] = sumDimension(daily, source, metric, prefix, w).slice(0, 25).map(([key, value]) => ({ key, value }))
  }
  for (const dimension of ['page', 'query', 'country', 'device']) {
    payload.breakdowns[`search_${dimension}`] = top
      .filter(t => t.window_key === w.key && t.dimension === dimension)
      .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions).slice(0, 25)
      .map(t => ({ key: t.key, value: Number(t.clicks), impressions: Number(t.impressions), position: Number(t.position) }))
  }
  return { status: complete ? 'complete' : 'provisional', payload }
}

/** Recomputes recent weeks in place, so late data and refunds correct the same row. */
export async function refreshWeeks(db: SupabaseClient, now: Date, count: number): Promise<CollectorResult> {
  const weeks = completedWeeks(ukDate(now), count)
  const [from, to] = [weeks[0].start, weeks[weeks.length - 1].end]
  const sources = await loadSources(db)
  const daily = await readAll<DailyRecord>(() => db.from('growth_daily').select('source, metric, date, dimension, value')
    // site_views (one row per page per day) is read on its own by lib/growth/site-views.ts
    .neq('source', 'site_views')
    .gte('date', from).lte('date', to).order('source').order('metric').order('date').order('dimension'))
  const top = await readAll<TopRow>(() => db.from('growth_breakdowns').select('window_key, dimension, key, clicks, impressions, position')
    .eq('source', 'gsc').in('window_key', weeks.map(w => w.key)).order('window_key').order('dimension').order('key'))

  // Weeks before anything was recorded would be rows of nulls; skip them.
  const firstDate = daily.map(d => d.date).sort()[0]
  const rows = weeks.filter(w => firstDate && w.end >= firstDate).map(w => ({
    week_start: w.start, week_end: w.end, ...buildWeek(w, daily, top, sources), computed_at: now.toISOString(),
  }))
  if (rows.length) await mustWrite(db.from('growth_weekly').upsert(rows))
  return { dataFrom: rows[0]?.week_start ?? null, dataThrough: rows[rows.length - 1]?.week_end ?? null }
}

export interface WeeklyRow { week_start: string; week_end: string; status: string; payload: WeeklyPayload; computed_at: string }

export async function loadWeeks(db: SupabaseClient, limit: number): Promise<WeeklyRow[]> {
  return mustRead<WeeklyRow[]>(db.from('growth_weekly').select('*').order('week_start', { ascending: false }).limit(limit))
}
