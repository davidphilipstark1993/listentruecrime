import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import type { AffiliateMarketplace } from '@/lib/affiliates/providers'

interface Props {
  params: Promise<{ id: string }>
}

// POST: manually verify a product's links. For each URL (the default
// affiliate URL plus every marketplace link) this makes one plain HTTP
// HEAD request and records the status in affiliate_product_checks
// (migration 040). No response body is ever read — this is a
// liveness check, not scraping.
//
// The availability status itself is NOT changed here: an admin
// confirms it in the product form (the "human confirmation" step),
// because a 200 from Amazon doesn't prove the right product is on
// the other end (Amazon answers 200 even for ASINs that don't exist), and a redirect or a blocked HEAD doesn't prove it's
// gone. Only last_verified_at is updated automatically.

interface CheckResult {
  marketplace: AffiliateMarketplace
  url: string
  http_status: number | null
  available: boolean
  note: string | null
}

async function headCheck(url: string): Promise<{ status: number | null; note: string | null }> {
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': 'ListenTrueCrime-LinkCheck/1.0 (+https://www.listentruecrime.com)' },
    })
    return { status: res.status, note: res.status === 405
        ? 'HEAD not allowed by the server — check the link in a browser instead'
        : res.ok
          ? 'Amazon answers this even for products that don’t exist — check the page in a browser'
          : null,
    }
  } catch (err) {
    return { status: null, note: err instanceof Error ? err.message.slice(0, 200) : 'Request failed' }
  }
}

export async function POST(_req: Request, { params }: Props) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError

  const { id } = await params
  const admin = createAdminClient()

  const [product, links] = await Promise.all([
    admin.from('affiliate_products').select('id, affiliate_url').eq('id', id).single(),
    admin.from('affiliate_product_links').select('marketplace, affiliate_url').eq('product_id', id),
  ])
  if (product.error || !product.data) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  if (links.error) {
    return NextResponse.json(
      { error: 'Marketplace links are unavailable — run supabase/migrations/039_affiliate_marketplace_links.sql and 040_affiliate_click_marketplace.sql in the Supabase SQL editor.' },
      { status: 400 },
    )
  }

  const targets: { marketplace: AffiliateMarketplace; url: string }[] = []
  if (product.data.affiliate_url) targets.push({ marketplace: 'uk', url: product.data.affiliate_url })
  for (const link of links.data ?? []) {
    targets.push({ marketplace: link.marketplace as AffiliateMarketplace, url: link.affiliate_url })
  }
  if (!targets.length) return NextResponse.json({ error: 'This product has no affiliate URL to check yet' }, { status: 400 })

  const results: CheckResult[] = []
  for (const target of targets) {
    const { status, note } = await headCheck(target.url)
    const available = status !== null && status >= 200 && status < 400
    results.push({ marketplace: target.marketplace, url: target.url, http_status: status, available, note })
  }

  const { error: insertError } = await admin.from('affiliate_product_checks').insert(
    results.map(r => ({
      product_id: id,
      marketplace: r.marketplace,
      http_status: r.http_status,
      available: r.available,
      checked_by: 'admin',
      note: r.note,
    })),
  )
  if (insertError) {
    return NextResponse.json(
      { error: 'Could not record the check — run supabase/migrations/040_affiliate_click_marketplace.sql in the Supabase SQL editor.' },
      { status: 400 },
    )
  }

  await admin.from('affiliate_products').update({ last_verified_at: new Date().toISOString() }).eq('id', id)

  revalidatePath('/', 'layout')
  return NextResponse.json({ ok: true, results })
}
