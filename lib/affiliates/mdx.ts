// Kept free of imports so it can be unit-tested without the @/ alias.

/**
 * Product slugs an article references inline, from either
 * <AffiliateProduct slug="..." /> or <FurtherReading slugs="a, b" />.
 */
export function extractAffiliateSlugs(mdx: string): string[] {
  const slugs = new Set<string>()
  Array.from(mdx.matchAll(/<AffiliateProduct\b[^>]*\bslug=["']([a-z0-9-]+)["']/g)).forEach(m => slugs.add(m[1]))
  Array.from(mdx.matchAll(/<FurtherReading\b[^>]*\bslugs=["']([a-z0-9,\s-]+)["']/g)).forEach(m =>
    parseSlugList(m[1]).forEach(s => slugs.add(s))
  )
  return Array.from(slugs)
}

export function parseSlugList(list: string): string[] {
  return list.split(',').map(s => s.trim()).filter(Boolean)
}

/**
 * Products that are listening subscriptions rather than books, so they
 * don't count as an article "having its own books" (the Audible box sits in
 * many posts via <FurtherReading slugs="audible-membership" />).
 */
export const SUBSCRIPTION_PRODUCT_SLUGS: ReadonlySet<string> = new Set(['audible-membership'])

export function isSubscriptionProduct(p: { slug: string; category?: string | null }): boolean {
  return p.category === 'subscription' || SUBSCRIPTION_PRODUCT_SLUGS.has(p.slug)
}

/**
 * Whether an article should get the featured "Further true crime reading"
 * fallback books: true when it places no book/audiobook inline (subscription
 * products such as the Audible membership box are ignored) and has no
 * end-of-article section placements.
 */
export function needsFallbackBooks(
  inlineProducts: Iterable<{ slug: string; category?: string | null }>,
  sectionCount: number,
): boolean {
  if (sectionCount > 0) return false
  for (const p of Array.from(inlineProducts)) if (!isSubscriptionProduct(p)) return false
  return true
}
