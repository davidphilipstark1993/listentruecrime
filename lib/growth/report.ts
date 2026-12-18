import type { SupabaseClient } from '@supabase/supabase-js'
import { addDays, reportWindows, ukDate, type Window } from './dates'
import { indexDaily, ratio, sumDimension, sumWindow, type DailyIndex, type DailyRecord } from './metrics'
import { loadSources, mustRead, readAll } from './store'
import type { SourceRow } from './types'
import { loadWeeks, type WeeklyRow } from './weekly'

// Read model for /admin/growth. Runs with the signed-in admin's own session,
// so row-level security (SELECT only, admins only) applies.

export interface Comparison { current: number | null; previous: number | null; note?: string }
export interface MetricLine { label: string; format: Format; better: 'up' | 'down' | 'neutral'; d7: Comparison; d28: Comparison }
export type Format = 'number' | 'percent' | 'position' | 'pence'

export interface TopItem { key: string; clicks: number; impressions: number; position: number; previous: { clicks: number; impressions: number; position: number } | null }

/** The two current windows and the two before them, ending on the source's last complete day. */
export function windowsFor(source: SourceRow | undefined): Record<string, Window> | null {
  if (!source?.data_through) return null
  return Object.fromEntries(reportWindows(source.data_through).map(w => [w.key, w]))
}

export function metricLine(
  index: DailyIndex, source: SourceRow | undefined, label: string, metric: string,
  opts: { format?: Format; better?: MetricLine['better']; per?: string } = {},
): MetricLine {
  const windows = windowsFor(source)
  const one = (key: string) => {
    if (!windows || !source) return { value: null as number | null, note: undefined as string | undefined }
    const top = sumWindow(index, source.source, metric, windows[key])
    const bottom = opts.per ? sumWindow(index, source.source, opts.per, windows[key]) : null
    return {
      value: bottom ? ratio(top.value, bottom.value) : top.value,
      note: top.value === null ? `${top.days} of ${top.expected} days held` : undefined,
    }
  }
  const compare = (n: string): Comparison => {
    const [c, p] = [one(n), one(`${n}_prev`)]
    return { current: c.value, previous: p.value, note: c.note }
  }
  return { label, format: opts.format ?? 'number', better: opts.better ?? 'up', d7: compare('7d'), d28: compare('28d') }
}

export function gaugeLine(index: DailyIndex, rows: DailyRecord[], label: string, source: string, metric: string): MetricLine {
  const latest = rows.filter(r => r.source === source && r.metric === metric).map(r => r.date).sort().pop()
  const at = (d: string) => index.get(`${source}|${metric}|${d}|`) ?? null
  const compare = (n: number): Comparison => latest ? { current: at(latest), previous: at(addDays(latest, -n)) } : { current: null, previous: null }
  return { label, format: 'number', better: 'up', d7: compare(7), d28: compare(28) }
}

/** A sync that has not succeeded for 36 hours has missed at least one daily run. */
export function isStale(s: SourceRow, now: Date): boolean {
  return Boolean(s.last_success_at) && now.getTime() - Date.parse(s.last_success_at!) > 36 * 3600 * 1000
}

export interface GrowthReport {
  sources: Record<string, SourceRow>
  index: DailyIndex
  daily: DailyRecord[]
  top: (dimension: string, days: 7 | 28) => TopItem[]
  pages: (source: string, metric: string, prefix: string, days: 7 | 28) => { key: string; current: number; previous: number | null }[]
  inspections: { total: number; verdicts: [string, number][]; oldest: string | null; newest: string | null; problems: { url: string; coverage_state: string | null; inspected_at: string }[] }
  weeks: WeeklyRow[]
  lastRun: { started_at: string; finished_at: string | null; status: string } | null
}

export async function loadReport(db: SupabaseClient, now: Date): Promise<GrowthReport> {
  const since = addDays(ukDate(now), -75) // 56 days plus slack for sources that lag or have stalled
  const [sourceRows, daily, breakdowns, inspected, weeks, runs] = await Promise.all([
    loadSources(db),
    readAll<DailyRecord>(() => db.from('growth_daily').select('source, metric, date, dimension, value')
      // site_views (one row per page per day) is read on its own by lib/growth/site-views.ts
      .neq('source', 'site_views').gte('date', since)
      .order('source').order('metric').order('date').order('dimension')),
    readAll<any>(() => db.from('growth_breakdowns').select('window_key, dimension, key, clicks, impressions, position')
      .eq('source', 'gsc').in('window_key', ['7d', '7d_prev', '28d', '28d_prev']).order('window_key').order('dimension').order('key')),
    readAll<any>(() => db.from('growth_url_inspections').select('url, verdict, coverage_state, inspected_at').order('url')),
    loadWeeks(db, 12),
    mustRead<any[]>(db.from('growth_runs').select('started_at, finished_at, status').order('started_at', { ascending: false }).limit(1)),
  ])
  const sources = Object.fromEntries(sourceRows.map(s => [s.source, s]))

  const states = new Map<string, number>()
  for (const i of inspected) states.set(i.coverage_state ?? 'Unknown', (states.get(i.coverage_state ?? 'Unknown') ?? 0) + 1)
  const times = inspected.map(i => i.inspected_at as string).sort()

  return {
    sources, daily, index: indexDaily(daily), weeks, lastRun: runs[0] ?? null,
    top: (dimension, days) => {
      const pick = (key: string) => breakdowns.filter(b => b.window_key === key && b.dimension === dimension)
      const previous = new Map(pick(`${days}d_prev`).map(b => [b.key, b]))
      return pick(`${days}d`).sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)
        .map(b => ({ key: b.key, clicks: Number(b.clicks), impressions: Number(b.impressions), position: Number(b.position), previous: previous.get(b.key) ?? null }))
    },
    pages: (source, metric, prefix, days) => {
      const w = windowsFor(sources[source])
      if (!w) return []
      const prevKnown = sumWindow(indexDaily(daily), source, metric, w[`${days}d_prev`]).value !== null
      const previous = new Map(sumDimension(daily, source, metric, prefix, w[`${days}d_prev`]))
      return sumDimension(daily, source, metric, prefix, w[`${days}d`])
        .map(([key, current]) => ({ key, current, previous: prevKnown ? previous.get(key) ?? 0 : null }))
    },
    inspections: {
      total: inspected.length, verdicts: Array.from(states).sort((a, b) => b[1] - a[1]),
      oldest: times[0] ?? null, newest: times[times.length - 1] ?? null,
      problems: inspected.filter(i => i.verdict !== 'PASS').slice(0, 25),
    },
  }
}
