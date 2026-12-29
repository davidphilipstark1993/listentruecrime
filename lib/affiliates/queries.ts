import { createAdminClient } from '@/lib/supabase/admin'
import type { AffiliateProduct } from '@/lib/types/database'
import { sanitizeEnv } from '@/lib/utils'
import {
  AUDIOBOOK_SLUG_SUFFIX,
  marketplaceFromCountry,
  resolveUsAmazonUrl,
  type AffiliateMarketplace,
  type AffiliatePageType,
} from '@/lib/affiliates/providers'

// Public-page reads. A product is only ever returned when it is active AND
// has an affiliate URL — so products added in admin without a real link
// never reach the site. Errors (e.g. a migration not yet applied) are
// logged and return empty results rather than breaking the page, unless
// the caller asks for `throwOnError` (see getAffiliateProductsForPage).

/**
 * Next's fetch cache outlives deployments, and a build renders pages from
 * whatever it already holds, even when that entry has expired. So after a
 * script adds products straight to the database, the next deploy could
 * prerender the bookshop from the old, empty response. Request headers are
 * part of the cache key: naming the deployment in one gives every deploy a
 * fresh read, while hourly ISR keeps working within it.
 */
function affiliateClient() {
  const deployment = process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || 'local'
  return createAdminClient({ headers: { 'x-ltc-deployment': deployment } })
}

const PUBLIC_COLUMNS = 'id, slug, provider, title, creator, description, affiliate_url, link_text, image_url, category, disclosure_required'

export type PublicRow = Pick<
  AffiliateProduct,
  'id' | 'slug' | 'provider' | 'title' | 'creator' | 'description' | 'affiliate_url' | 'link_text' | 'image_url' | 'category' | 'disclosure_required'
>

export type PublicAffiliateProduct = PublicRow & {
  affiliate_url: string
  /** Marketplace the resolved affiliate_url belongs to ('uk' unless a link exists for the visitor's marketplace). */
  marketplace: AffiliateMarketplace
  /**
   * Amazon.com URL for US visitors on statically cached pages. A stored US
   * ASIN when one exists, otherwise a tagged amazon.com search. Never a UK ASIN.
   */
  us_affiliate_url?: string | null
  /** Live audiobook edition of this book, when one exists (see AUDIOBOOK_SLUG_SUFFIX). */
  audiobook?: PublicAffiliateProduct
}

export interface PageAffiliates {
  products: PublicAffiliateProduct[]
  /** Editorial context set on the placement in admin, if any. */
  note: string | null
}

function isRenderable<T extends Pick<AffiliateProduct, 'affiliate_url'>>(p: T): p is T & { affiliate_url: string } {
  return Boolean(p.affiliate_url)
}

/**
 * Visitor country (ISO alpha-2, e.g. the x-vercel-ip-country header) to
 * the marketplace whose links they should get. US, CA, AU and IE have
 * their own; NZ is served AU (no NZ programme); everything else, and an
 * unknown country, gets the UK default.
 */
export function resolveVisitorMarketplace(countryCode?: string | null): AffiliateMarketplace {
  return marketplaceFromCountry(countryCode)
}

/** The configured Amazon.com Associates tag, or null when none is set. */
export function amazonUsTag(): string | null {
  const raw = process.env.NEXT_PUBLIC_AMAZON_US_TAG
  const tag = raw ? sanitizeEnv(raw) : ''
  return tag || null
}

async function storedLinksFor(
  productIds: string[],
  marketplace: AffiliateMarketplace,
): Promise<Map<string, string>> {
  if (!productIds.length) return new Map()
  try {
    const supabase = affiliateClient()
    const { data, error } = await supabase
      .from('affiliate_product_links')
      .select('product_id, affiliate_url')
      .in('product_id', productIds)
      .eq('marketplace', marketplace)
    if (!error && data) {
      return new Map((data as { product_id: string; affiliate_url: string }[]).map(l => [l.product_id, l.affiliate_url]))
    }
  } catch {
    // Links table unavailable: fall through to search/UK links
  }
  return new Map()
}

function withUsUrl(
  product: PublicAffiliateProduct,
  storedUsUrl: string | undefined,
  usTag: string | null,
): PublicAffiliateProduct {
  if (product.provider !== 'amazon' && product.provider !== 'audible') return product
  const us = resolveUsAmazonUrl({
    ukUrl: product.affiliate_url,
    usTag,
    storedUsUrl,
    title: product.title,
    creator: product.creator,
  })
  return us ? { ...product, us_affiliate_url: us } : product
}

/**
 * Swaps in the visitor's marketplace link where one exists (migration
 * 039). Stored affiliate_product_links rows always win. For the US with
 * no stored row, US visitors get a tagged amazon.com search for the
 * title and author — never the UK ASIN copied onto amazon.com.
 * UK visitors keep the amazon.co.uk URL; a US URL is still attached so
 * statically cached pages can swap after hydration. Fails soft — if the
 * links table isn't there yet (migration not applied), stored links are
 * skipped.
 */
export async function resolveMarketplaceLinks(
  products: PublicRow[],
  marketplace: AffiliateMarketplace,
): Promise<PublicAffiliateProduct[]> {
  const base = products.filter(isRenderable).map(p => ({ ...p, marketplace: 'uk' as AffiliateMarketplace }))
  if (base.length === 0) return base

  const usTag = amazonUsTag()
  const ids = base.map(p => p.id)
  // Stored US links are used even when the env tag is missing: the pasted
  // Associates URL already carries its own tag.
  const storedUs = (usTag || marketplace === 'us') ? await storedLinksFor(ids, 'us') : new Map<string, string>()
  const withUs = base.map(p => withUsUrl(p, storedUs.get(p.id), usTag))

  if (marketplace === 'uk') return withUs

  const stored = marketplace === 'us' ? storedUs : await storedLinksFor(ids, marketplace)
  return withUs.map(p => {
    if (marketplace === 'us') {
      const storedUrl = stored.get(p.id)
      if (storedUrl) return { ...p, affiliate_url: storedUrl, marketplace: 'us', us_affiliate_url: storedUrl }
      if (p.us_affiliate_url) return { ...p, affiliate_url: p.us_affiliate_url, marketplace: 'us' }
    }
    const url = stored.get(p.id)
    if (url) return { ...p, affiliate_url: url, marketplace }
    return p
  })
}

async function fetchLiveBySlugs(slugs: string[], marketplace: AffiliateMarketplace): Promise<PublicAffiliateProduct[]> {
  if (!slugs.length) return []
  const supabase = affiliateClient()
  const { data, error } = await supabase
    .from('affiliate_products')
    .select(PUBLIC_COLUMNS)
    .in('slug', slugs)
    .eq('active', true)
    .not('affiliate_url', 'is', null)
  if (error || !data) {
    console.error('Affiliate products read failed:', error?.message)
    return []
  }
  return resolveMarketplaceLinks(data as unknown as PublicRow[], marketplace)
}

/**
 * Attaches live audiobook editions to their books, and drops a standalone
 * audiobook from the list when its book is already shown (it appears as
 * the book's "Prefer to listen?" line instead).
 */
async function withAudiobooks(products: PublicAffiliateProduct[], marketplace: AffiliateMarketplace): Promise<PublicAffiliateProduct[]> {
  const books = products.filter(p => !p.slug.endsWith(AUDIOBOOK_SLUG_SUFFIX))
  const audiobooks = await fetchLiveBySlugs(books.map(b => b.slug + AUDIOBOOK_SLUG_SUFFIX), marketplace)
  const bySlug = new Map(audiobooks.map(a => [a.slug, a]))
  const bookSlugs = new Set(books.map(b => b.slug))

  return products
    .filter(p => !(p.slug.endsWith(AUDIOBOOK_SLUG_SUFFIX) && bookSlugs.has(p.slug.slice(0, -AUDIOBOOK_SLUG_SUFFIX.length))))
    .map(p => {
      const audiobook = bySlug.get(p.slug + AUDIOBOOK_SLUG_SUFFIX)
      return audiobook ? { ...p, audiobook } : p
    })
}

/**
 * Products placed on a page. With `throwOnError`, a failed read throws
 * instead of returning nothing: for pages that are nothing but products,
 * that makes an ISR refresh keep the last good page rather than cache an
 * empty shelf for an hour.
 */
export async function getAffiliateProductsForPage(
  pageType: AffiliatePageType,
  pageKey: string,
  marketplace: AffiliateMarketplace = 'uk',
  { throwOnError = false }: { throwOnError?: boolean } = {},
): Promise<PageAffiliates> {
  const supabase = affiliateClient()
  const { data, error } = await supabase
    .from('affiliate_placements')
    .select(`position, note, product:affiliate_products!inner(${PUBLIC_COLUMNS})`)
    .eq('page_type', pageType)
    .eq('page_key', pageKey)
    .eq('product.active', true)
    .not('product.affiliate_url', 'is', null)
    .order('position', { ascending: true })

  if (error || !data) {
    const message = `Affiliate placements read failed for ${pageType}:${pageKey}: ${error?.message ?? 'no data'}`
    if (throwOnError) throw new Error(message)
    console.error(message)
    return { products: [], note: null }
  }
  const products = await resolveMarketplaceLinks(data.map(row => row.product as unknown as PublicRow), marketplace)
  const note = data.map(row => row.note as string | null).find(Boolean) ?? null
  return { products: await withAudiobooks(products, marketplace), note }
}

export async function getAffiliateProductsBySlugs(
  slugs: string[],
  marketplace: AffiliateMarketplace = 'uk',
): Promise<Map<string, PublicAffiliateProduct>> {
  const products = await withAudiobooks(await fetchLiveBySlugs(slugs, marketplace), marketplace)
  return new Map(products.map(p => [p.slug, p]))
}

/**
 * Featured products for the bookshop hub (migration 039 `is_featured`).
 * Fails soft: if the column/table isn't applied live yet, the query
 * errors and the hub simply shows no featured section.
 */
export async function getFeaturedAffiliateProducts(
  marketplace: AffiliateMarketplace = 'uk',
): Promise<PublicAffiliateProduct[]> {
  try {
    const supabase = affiliateClient()
    const { data, error } = await supabase
      .from('affiliate_products')
      .select(`${PUBLIC_COLUMNS}, is_featured`)
      .eq('active', true)
      .eq('is_featured', true)
      .not('affiliate_url', 'is', null)
      .order('title', { ascending: true })
    if (error || !data) return []
    const products = await resolveMarketplaceLinks(data as unknown as PublicRow[], marketplace)
    return withAudiobooks(products, marketplace)
  } catch {
    return []
  }
}

/**
 * Books to show at the end of an article that has no placements of its
 * own: up to `limit` featured, live books/audiobooks, skipping any the
 * article already shows inline.
 */
export async function getFallbackAffiliateProducts(
  marketplace: AffiliateMarketplace = 'uk',
  limit = 3,
  excludeSlugs: Iterable<string> = [],
): Promise<PublicAffiliateProduct[]> {
  const exclude = new Set(excludeSlugs)
  const featured = await getFeaturedAffiliateProducts(marketplace)
  return featured
    .filter(p => (p.category === 'book' || p.category === 'audiobook') && !exclude.has(p.slug))
    .slice(0, Math.max(0, limit))
}

/** Providers whose disclosure applies to these products, including attached audiobooks. */
export function disclosedProviders(products: PublicAffiliateProduct[]): string[] {
  return products.flatMap(p => [p, ...(p.audiobook ? [p.audiobook] : [])]).filter(p => p.disclosure_required).map(p => p.provider)
}
