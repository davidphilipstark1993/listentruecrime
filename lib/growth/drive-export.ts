import type { SupabaseClient } from '@supabase/supabase-js'
import { googleToken, SCOPES } from './google'
import { fetchJson } from './http'
import { SourceError, type CollectorResult, type SourceRow } from './types'
import { loadSources } from './store'
import { loadWeeks, type WeeklyRow } from './weekly'

// Rewrites one private Google Sheet with the weekly aggregates, one figure per
// row, so a reader never has to know the table layout. Blank = not available.

type Cell = string | number
export const HEADER = ['week_start', 'week_end', 'week_status', 'source', 'metric', 'item', 'value', 'impressions', 'avg_position', 'note', 'source_last_success_utc', 'computed_at_utc']

export function sheetRows(weeks: WeeklyRow[], sources: SourceRow[]): Cell[][] {
  const synced = new Map(sources.map(s => [s.source, s.last_success_at ?? '']))
  const rows: Cell[][] = [HEADER]
  for (const w of weeks) {
    const base = [w.week_start, w.week_end, w.status]
    for (const [source, metrics] of Object.entries(w.payload.metrics)) {
      for (const [metric, value] of Object.entries(metrics)) {
        rows.push([...base, source, metric, '', value ?? '', '', '',
          value === null ? w.payload.gaps[source] ?? 'Incomplete data for this week' : w.payload.gaps[source] ?? '', synced.get(source) ?? '', w.computed_at])
      }
    }
    for (const [name, items] of Object.entries(w.payload.breakdowns)) {
      for (const i of items) rows.push([...base, name, 'top_items', i.key, i.value, i.impressions ?? '', i.position ?? '', '', '', w.computed_at])
    }
  }
  return rows
}

export async function exportToDrive(db: SupabaseClient): Promise<CollectorResult> {
  const id = process.env.GROWTH_SHEET_ID?.trim()
  if (!id) throw new SourceError('not_configured', 'The GROWTH_SHEET_ID repository secret is not set')
  if (!/^[\w-]{20,}$/.test(id)) throw new SourceError('not_configured', 'GROWTH_SHEET_ID is not a Google Sheet ID')
  const headers = { Authorization: `Bearer ${await googleToken(SCOPES.sheets, 'drive_export')}`, 'Content-Type': 'application/json' }
  const opts = { source: 'drive_export' }

  // Refuse to write business figures to a sheet that opens without signing in.
  const anonymous = await fetch(`https://docs.google.com/spreadsheets/d/${id}/export?format=csv`, { redirect: 'follow', signal: AbortSignal.timeout(30_000) })
  if (anonymous.ok && anonymous.headers.get('content-type')?.includes('text/csv')) {
    throw new SourceError('permission', 'The reporting sheet is open to anyone with the link. Set it to Restricted; nothing was exported')
  }

  const api = `https://sheets.googleapis.com/v4/spreadsheets/${id}`
  const meta = await fetchJson<{ sheets: { properties: { sheetId: number; title: string; gridProperties: { rowCount: number; columnCount: number } } }[] }>(
    `${api}?fields=sheets.properties(sheetId,title,gridProperties)`, { headers }, opts)
  const tab = meta.sheets[0].properties
  const weeks = await loadWeeks(db, 26)
  const rows = sheetRows(weeks, await loadSources(db))
  const tabRef = (cells: string) => encodeURIComponent(`'${tab.title.replace(/'/g, "''")}'!${cells}`)

  // Resize to fit exactly, which also drops rows left over from a longer export.
  await fetchJson(`${api}:batchUpdate`, {
    method: 'POST', headers,
    body: JSON.stringify({ requests: [{ updateSheetProperties: {
      properties: { sheetId: tab.sheetId, gridProperties: { rowCount: rows.length, columnCount: HEADER.length } },
      fields: 'gridProperties(rowCount,columnCount)',
    } }] }),
  }, opts)
  // RAW: search queries are stored as text and can never run as formulas.
  const res = await fetchJson<{ updatedRows?: number }>(`${api}/values/${tabRef('A1')}?valueInputOption=RAW`, {
    method: 'PUT', headers, body: JSON.stringify({ values: rows }),
  }, opts)
  if (res.updatedRows !== rows.length) throw new SourceError('invalid_response', 'Google Sheets did not confirm every row')
  return { dataFrom: weeks[weeks.length - 1]?.week_start ?? null, dataThrough: weeks[0]?.week_end ?? null, detail: { rows: rows.length } }
}
