import type { Window } from './dates'
import { dateRange } from './dates'

// Metrics that add up over time, by source. position_weight is internal: it is
// only ever shown divided by impressions.
export const FLOWS: Record<string, string[]> = {
  gsc: ['clicks', 'impressions', 'position_weight'],
  ga4: ['page_views', 'eligible_page_views'],
  affiliate_clicks: ['clicks'],
  leads: ['enquiries', 'qualified'],
  shop: ['gross_receipts_pence', 'refunds_pence', 'paid_orders'],
  newsletter: ['delivered', 'unique_clicks', 'clicks', 'unique_opens', 'bounces', 'unsubscribes'],
  subscribers: ['confirmed', 'unsubscribed'],
  content: ['articles', 'podcast_profiles'],
  tasks: ['merged_changes'],
}

export interface DailyRecord { source: string; metric: string; date: string; dimension: string; value: number }

export type DailyIndex = Map<string, number>
const key = (source: string, metric: string, dimension: string, date: string) => `${source}|${metric}|${date}|${dimension}`

export function indexDaily(rows: DailyRecord[]): DailyIndex {
  return new Map(rows.map(r => [key(r.source, r.metric, r.dimension, r.date), Number(r.value)]))
}

export interface WindowSum { value: number | null; days: number; expected: number }

/** Sums daily totals. If any day is missing the value is null: a partial sum would look like a fall. */
export function sumWindow(index: DailyIndex, source: string, metric: string, w: Pick<Window, 'start' | 'end'>): WindowSum {
  const dates = dateRange(w.start, w.end)
  const values = dates.map(d => index.get(key(source, metric, '', d))).filter((v): v is number => v !== undefined)
  return { value: values.length === dates.length ? values.reduce((a, b) => a + b, 0) : null, days: values.length, expected: dates.length }
}

/** Totals per dimension value with the given prefix, largest first. */
export function sumDimension(rows: DailyRecord[], source: string, metric: string, prefix: string, w: Pick<Window, 'start' | 'end'>): [string, number][] {
  const out = new Map<string, number>()
  for (const r of rows) {
    if (r.source !== source || r.metric !== metric || !r.dimension.startsWith(prefix) || r.date < w.start || r.date > w.end) continue
    const k = r.dimension.slice(prefix.length)
    out.set(k, (out.get(k) ?? 0) + Number(r.value))
  }
  return Array.from(out).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

export const ratio = (a: number | null, b: number | null): number | null => (a === null || !b ? null : a / b)
