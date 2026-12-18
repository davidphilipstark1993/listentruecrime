import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sanitizePagePath, shouldCountRequest } from '@/lib/analytics/pageview'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// Receives one sendBeacon() per page navigation from <PageviewBeacon>, and adds
// one to today's counters in growth_daily (source 'site_views'): the site total
// and the page path. Migration 051's record_pageview() does both in a single
// atomic upsert. No cookie, IP address, user agent or visitor identifier is
// stored. Always answers 204, so a failed count never surfaces to the visitor.

const noContent = () => new NextResponse(null, { status: 204 })

export async function POST(req: Request) {
  if (!shouldCountRequest(req.headers)) return noContent()

  let body: unknown
  try {
    // sendBeacon posts text/plain or application/json; read either as text.
    const raw = await req.text()
    if (raw.length > 1000) return noContent()
    body = JSON.parse(raw)
  } catch {
    return noContent()
  }

  const path = sanitizePagePath((body as { path?: unknown } | null)?.path)
  if (!path) return noContent()

  const { error } = await createAdminClient().rpc('record_pageview', { p_path: path })
  if (error) console.error('Pageview count failed (is migration 051 applied?):', error.message)
  return noContent()
}
