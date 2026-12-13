import type { SupabaseClient } from '@supabase/supabase-js'
import { ukDate } from '../dates'
import { fetchJson } from '../http'
import { log } from '../log'
import { mustRead, mustWrite, readAll } from '../store'
import { SourceError, type CollectorResult } from '../types'
import { gscSession } from './gsc'
import { fetchSitemapUrls, priorityUrls } from './seo'

// Google allows 2,000 inspections a day and 600 a minute per property.
export const INSPECTIONS_PER_RUN = 100

/** Never-inspected URLs first (in priority order), then the stalest. */
export function chooseUrls(priority: string[], inspected: Map<string, string>, limit: number): string[] {
  const fresh = priority.filter(u => !inspected.has(u))
  const stale = priority.filter(u => inspected.has(u)).sort((a, b) => inspected.get(a)!.localeCompare(inspected.get(b)!))
  return [...fresh, ...stale].slice(0, limit)
}

export async function collectInspections(now: Date, db: SupabaseClient): Promise<CollectorResult> {
  const { site, headers } = await gscSession('url_inspection')
  const urls = await fetchSitemapUrls('url_inspection')
  const topPages = await mustRead<{ key: string }[]>(db.from('growth_breakdowns').select('key')
    .eq('source', 'gsc').eq('window_key', '28d').eq('dimension', 'page').order('clicks', { ascending: false }))
  const seen = await readAll<{ url: string; inspected_at: string }>(() => db.from('growth_url_inspections').select('url, inspected_at').order('url'))
  const queue = chooseUrls(priorityUrls(urls, topPages.map(p => p.key)), new Map(seen.map(s => [s.url, s.inspected_at])), INSPECTIONS_PER_RUN)

  let done = 0
  let failed = 0
  let quotaHit = false
  let firstError: SourceError | null = null
  for (const url of queue) {
    try {
      const res = await fetchJson<{ inspectionResult?: { indexStatusResult?: Record<string, string> } }>(
        'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect',
        { method: 'POST', headers, body: JSON.stringify({ inspectionUrl: url, siteUrl: site }) },
        { source: 'url_inspection', attempts: 3 },
      )
      const r = res.inspectionResult?.indexStatusResult
      if (!r) { failed++; continue }
      await mustWrite(db.from('growth_url_inspections').upsert({
        url, inspected_at: now.toISOString(), verdict: r.verdict ?? null, coverage_state: r.coverageState ?? null,
        indexing_state: r.indexingState ?? null, robots_state: r.robotsTxtState ?? null, page_fetch_state: r.pageFetchState ?? null,
        google_canonical: r.googleCanonical ?? null, user_canonical: r.userCanonical ?? null, last_crawl_at: r.lastCrawlTime ?? null,
      }))
      done++
    } catch (err) {
      if (!(err instanceof SourceError) || err.kind === 'database') throw err
      firstError ??= err
      failed++
      if (err.kind === 'rate_limited') { quotaHit = true; break }
      if (err.kind === 'permission' && done === 0) throw err
      log('inspection_failed', { source: 'url_inspection', kind: err.kind, http: err.httpStatus })
    }
  }
  if (done === 0 && firstError) throw firstError

  const warnings: string[] = []
  if (quotaHit) warnings.push('Google’s inspection quota was reached; the rest of the sample continues tomorrow')
  else if (failed) warnings.push(`${failed} of ${queue.length} inspections failed and will be retried`)
  return { dataThrough: ukDate(now), warnings, detail: { sitemap_urls: urls.length, inspected_this_run: done } }
}
