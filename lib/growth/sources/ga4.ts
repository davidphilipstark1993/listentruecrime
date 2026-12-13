import type { SupabaseClient } from '@supabase/supabase-js'
import { eligiblePaths } from '../eligible'
import { addDays, dateRange, ukDate } from '../dates'
import { googleToken, SCOPES } from '../google'
import { fetchJson } from '../http'
import { SourceError, type CollectorResult, type DailyRow } from '../types'

const LIMIT = 100_000
// GA4 can revise a day for up to ~48 h, so the latest two days are left out.
const SETTLE_DAYS = 2

export interface Ga4Row { dimensionValues: { value: string }[]; metricValues: { value: string }[] }

export function dailyFromGa4(rows: Ga4Row[], eligible: Set<string>, from: string, to: string): DailyRow[] {
  const perPage = new Map<string, number>()
  const total = new Map<string, number>(dateRange(from, to).map(d => [d, 0]))
  const all = new Map<string, number>(total)
  for (const r of rows) {
    const raw = r.dimensionValues[0].value
    const date = `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`
    const path = r.dimensionValues[1].value.replace(/(.)\/$/, '$1')
    const views = Number(r.metricValues[0].value)
    if (!all.has(date)) continue
    all.set(date, all.get(date)! + views)
    if (!eligible.has(path)) continue
    total.set(date, total.get(date)! + views)
    perPage.set(`${date}|${path}`, (perPage.get(`${date}|${path}`) ?? 0) + views)
  }
  return [
    ...Array.from(all, ([date, value]) => ({ metric: 'page_views', date, value })),
    ...Array.from(total, ([date, value]) => ({ metric: 'eligible_page_views', date, value })),
    ...Array.from(perPage, ([k, value]) => ({
      metric: 'eligible_page_views', date: k.slice(0, 10), dimension: `page:${k.slice(11)}`, value,
    })),
  ]
}

export async function collectGa4(now: Date, db: SupabaseClient, opts: { backfill: boolean }): Promise<CollectorResult> {
  const token = await googleToken(SCOPES.analytics, 'ga4')
  const property = process.env.GA4_PROPERTY_ID?.trim()
  if (!property || !/^\d+$/.test(property)) {
    throw new SourceError('not_configured', 'The GA4_PROPERTY_ID repository variable is not set to the numeric GA4 property ID')
  }
  const eligible = await eligiblePaths(db)
  const to = addDays(ukDate(now), -SETTLE_DAYS)
  const requestedFrom = addDays(to, opts.backfill ? -179 : -62)
  const rows: Ga4Row[] = []
  let timezone: string | undefined
  for (let offset = 0; ; offset += LIMIT) {
    const res = await fetchJson<{ rows?: Ga4Row[]; rowCount?: number; metadata?: { timeZone?: string } }>(
      `https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dateRanges: [{ startDate: requestedFrom, endDate: to }],
          dimensions: [{ name: 'date' }, { name: 'pagePath' }],
          metrics: [{ name: 'screenPageViews' }], limit: LIMIT, offset,
        }),
      }, { source: 'ga4' })
    timezone = res.metadata?.timeZone
    rows.push(...(res.rows ?? []))
    if (!res.rows?.length || rows.length >= (res.rowCount ?? 0)) break
  }
  if (!rows.length) throw new SourceError('invalid_response', 'GA4 returned no page views for the property')
  // Days before the first recorded view are unknown, not zero.
  const first = rows.map(r => r.dimensionValues[0].value).sort()[0]
  const from = `${first.slice(0, 4)}-${first.slice(4, 6)}-${first.slice(6, 8)}`
  return {
    daily: dailyFromGa4(rows, eligible, from, to), range: { from, to }, dataFrom: from, dataThrough: to,
    detail: { eligible_pages: eligible.size, timezone },
  }
}
