import { addDays, completedWeeks, reportWindows, ukDate, type Window } from '../dates'
import { googleToken, SCOPES } from '../google'
import { fetchJson } from '../http'
import { SourceError, type BreakdownRow, type CollectorResult, type DailyRow } from '../types'

const API = 'https://www.googleapis.com/webmasters/v3'
const HOST = 'listentruecrime.com'
const TOP = 50
const FULL = 5000 // previous-window rows are fetched deep so top pages can be matched

export interface GscRow { keys: string[]; clicks: number; impressions: number; position: number }

/** Domain property first, then the https URL-prefix ones. */
export function pickSite(sites: { siteUrl: string; permissionLevel: string }[]): string | null {
  const usable = sites.filter(s => s.permissionLevel !== 'siteUnverifiedUser').map(s => s.siteUrl)
  return [`sc-domain:${HOST}`, `https://${HOST}/`, `https://www.${HOST}/`].find(s => usable.includes(s)) ?? null
}

export async function gscSession(source: string): Promise<{ site: string; headers: Record<string, string> }> {
  const headers = { Authorization: `Bearer ${await googleToken(SCOPES.searchConsole, source)}`, 'Content-Type': 'application/json' }
  const { siteEntry = [] } = await fetchJson<{ siteEntry?: { siteUrl: string; permissionLevel: string }[] }>(`${API}/sites`, { headers }, { source })
  const site = pickSite(siteEntry)
  if (!site) throw new SourceError('permission', `The service account has not been added to the ${HOST} Search Console property`)
  return { site, headers }
}

export function dailyFromRows(rows: GscRow[]): DailyRow[] {
  return rows.flatMap(r => [
    { metric: 'clicks', date: r.keys[0], value: r.clicks },
    { metric: 'impressions', date: r.keys[0], value: r.impressions },
    // Stored as a sum so any window's average can be weighted by impressions.
    { metric: 'position_weight', date: r.keys[0], value: r.position * r.impressions },
  ])
}

export async function collectGsc(now: Date, opts: { backfill: boolean }): Promise<CollectorResult> {
  const { site, headers } = await gscSession('gsc')
  const query = async (start: string, end: string, dimension: string, rowLimit: number) => {
    const res = await fetchJson<{ rows?: GscRow[] }>(`${API}/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
      method: 'POST', headers,
      body: JSON.stringify({ startDate: start, endDate: end, dimensions: [dimension], rowLimit, dataState: 'final' }),
    }, { source: 'gsc' })
    return res.rows ?? []
  }

  const today = ukDate(now)
  const from = addDays(today, opts.backfill ? -485 : -70) // Google keeps 16 months
  const days = await query(from, today, 'date', 1000)
  if (!days.length) throw new SourceError('invalid_response', 'Search Console returned no final data for the property')
  const dates = days.map(d => d.keys[0]).sort()
  const through = dates[dates.length - 1]

  const lastWeek = completedWeeks(today, 2).filter(w => w.end <= through).slice(-1)
  const windows: Window[] = [...reportWindows(through), ...lastWeek]
  const breakdowns: BreakdownRow[] = []
  for (const dimension of ['page', 'query', 'country', 'device']) {
    const topKeys: Record<string, Set<string>> = {}
    for (const w of windows) {
      const isPrev = w.key.endsWith('_prev')
      let rows = await query(w.start, w.end, dimension, isPrev ? FULL : TOP)
      if (isPrev) {
        const wanted = topKeys[w.key.replace('_prev', '')]
        rows = rows.filter(r => wanted.has(r.keys[0]))
      } else {
        topKeys[w.key] = new Set(rows.map(r => r.keys[0]))
      }
      for (const r of rows) {
        breakdowns.push({
          window_key: w.key, dimension, key: r.keys[0], period_start: w.start, period_end: w.end,
          clicks: r.clicks, impressions: r.impressions, position: r.position,
        })
      }
    }
  }

  return {
    daily: dailyFromRows(days), range: { from, to: through }, breakdowns,
    dataFrom: dates[0], dataThrough: through,
    detail: { property: site, timezone: 'America/Los_Angeles' },
  }
}
