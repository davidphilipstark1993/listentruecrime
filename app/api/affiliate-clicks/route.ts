import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isBot } from '@/lib/ads/track'
import { createAdminClient } from '@/lib/supabase/admin'
import { AFFILIATE_MARKETPLACE_VALUES, AFFILIATE_PROVIDER_IDS } from '@/lib/affiliates/providers'

// Receives the sendBeacon() fired by <AffiliateLink> on click. Stores
// only provider / product / page / placement / marketplace, the visitor's
// country (two letters, from Vercel) and the server timestamp — no IP address, user agent, cookies or user ID.
// Always answers 204 so a failed write never surfaces to the visitor.
// `marketplace` is optional: clicks from before migration 040 (which
// added the column) arrive without it, and the insert must still work.

const clickSchema = z.object({
  provider: z.enum(AFFILIATE_PROVIDER_IDS),
  product_slug: z.string().trim().max(120).regex(/^[a-z0-9-]+$/).optional(),
  placement: z.string().trim().max(60).optional(),
  marketplace: z.enum(AFFILIATE_MARKETPLACE_VALUES).optional(),
  page_path: z.string().trim().max(300).startsWith('/'),
})

export async function POST(req: Request) {
  // Headers are only looked at to turn away crawlers and other sites, and for the
  // country Vercel works out. Nothing else from them is stored.
  if (isBot(req.headers.get('user-agent')) || req.headers.get('sec-fetch-site') === 'cross-site') {
    return new NextResponse(null, { status: 204 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return new NextResponse(null, { status: 204 })
  }

  const parsed = clickSchema.safeParse(body)
  if (!parsed.success) return new NextResponse(null, { status: 204 })

  const { provider, product_slug, placement, marketplace, page_path } = parsed.data
  const country = req.headers.get('x-vercel-ip-country')?.toUpperCase() ?? ''
  const supabase = createAdminClient()

  let product_id: string | null = null
  if (product_slug) {
    const { data } = await supabase.from('affiliate_products').select('id').eq('slug', product_slug).maybeSingle()
    product_id = data?.id ?? null
  }

  // If migration 040 hasn't been applied yet there is no marketplace
  // column — retry without it rather than dropping the click.
  const insertRow = (newColumns: boolean) =>
    supabase.from('affiliate_clicks').insert({
      provider,
      product_id,
      product_slug: product_slug ?? null,
      placement: placement ?? null,
      ...(newColumns && marketplace ? { marketplace } : {}),
      ...(newColumns && /^[A-Z]{2}$/.test(country) ? { country } : {}),
      // Path only — strip any query string or fragment in case one slipped through
      page_path: page_path.split(/[?#]/)[0],
    })

  const { error } = await insertRow(true)
  if (error && (error.code === '42703' || error.code === 'PGRST204')) {
    const retry = await insertRow(false)
    if (retry.error) console.error('Affiliate click insert error:', retry.error.message)
  } else if (error) {
    console.error('Affiliate click insert error:', error.message)
  }

  return new NextResponse(null, { status: 204 })
}
