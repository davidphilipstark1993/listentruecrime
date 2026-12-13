// Pure helpers for the /admin/affiliates analytics views. Kept out of
// the page component so they can be unit-tested.

import type { AffiliatePlacement, AffiliateProduct } from '@/lib/types/database'

/** The public path a placement renders on, for matching against click page_paths. */
export function placementPath(placement: Pick<AffiliatePlacement, 'page_type' | 'page_key'>): string {
  const { page_type, page_key } = placement
  switch (page_type) {
    case 'blog':
      return `/blog/${page_key}`
    case 'podcast':
      return `/podcasts/${page_key}`
    case 'case':
      return `/cases/${page_key}`
    case 'page':
      if (page_key === 'bookshop') return '/bookshop'
      if (page_key.startsWith('bookshop-')) return `/bookshop/${page_key.slice('bookshop-'.length)}`
      if (page_key.startsWith('category-')) return `/category/${page_key.slice('category-'.length)}`
      if (page_key.startsWith('platform-')) return `/platform/${page_key.slice('platform-'.length)}`
      if (page_key.startsWith('podcasts-like-')) return `/podcasts-like/${page_key.slice('podcasts-like-'.length)}`
      return `/${page_key}`
    default:
      return `/${page_key}`
  }
}

export interface MonetisedPage {
  path: string
  /** Distinct live products shown on the page. */
  products: number
}

/**
 * Every page carrying at least one live affiliate link: placement rows
 * plus inline MDX use in articles (inlineUsage maps product slug →
 * article slugs). Only active products with a URL count — an inactive
 * product renders nothing.
 */
export function monetisedPages(
  products: AffiliateProduct[],
  placements: AffiliatePlacement[],
  inlineUsage: Record<string, string[]>,
): MonetisedPage[] {
  const liveById = new Map(products.filter(p => p.active && p.affiliate_url).map(p => [p.id, p]))
  const liveSlugs = new Set(Array.from(liveById.values()).map(p => p.slug))
  const byPath = new Map<string, Set<string>>()
  const add = (path: string, productKey: string) => {
    const set = byPath.get(path) ?? new Set<string>()
    set.add(productKey)
    byPath.set(path, set)
  }
  for (const placement of placements) {
    if (liveById.has(placement.product_id)) add(placementPath(placement), placement.product_id)
  }
  for (const [slug, articleSlugs] of Object.entries(inlineUsage)) {
    if (!liveSlugs.has(slug)) continue
    for (const articleSlug of articleSlugs) add(`/blog/${articleSlug}`, slug)
  }
  return Array.from(byPath.entries())
    .map(([path, set]) => ({ path, products: set.size }))
    .sort((a, b) => b.products - a.products || a.path.localeCompare(b.path))
}

/** Monetised pages with no clicks in the period — placement without traction. */
export function zeroClickPages(pages: MonetisedPage[], clickedPaths: Set<string>): MonetisedPage[] {
  return pages.filter(p => !clickedPaths.has(p.path))
}

/** Click counts keyed by product category, via the clicked product slug. */
export function clicksByCategory(
  clicks: { product_slug: string | null }[],
  products: Pick<AffiliateProduct, 'slug' | 'category'>[],
  categoryLabels: Record<string, string>,
): [string, number][] {
  const categoryBySlug = new Map(products.map(p => [p.slug, p.category ?? 'other']))
  const counts = new Map<string, number>()
  for (const click of clicks) {
    const category = click.product_slug ? categoryBySlug.get(click.product_slug) : undefined
    const label = category ? categoryLabels[category] ?? category : '(unmanaged link)'
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  return Array.from(counts.entries()).sort((a, b) => b[1] - a[1])
}
