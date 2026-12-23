import { BASE } from '@/lib/seo/config'

export interface BookshopSchemaProduct {
  id: string
  slug: string
  title: string
  affiliate_url: string
}

export interface BookshopSchemaInput {
  title: string
  description: string
  path: string
  /** Products in the order the page renders them. */
  products: BookshopSchemaProduct[]
  /** Shelf links, listed only when the page shows them and has no products. */
  categories?: readonly { href: string; label: string }[]
}

/**
 * CollectionPage JSON-LD for /bookshop and its shelves. mainEntity is an
 * ItemList of what the page actually renders: its products (deduplicated by
 * id and slug), or, on a page with no products yet, its category links.
 * Omitted when there is nothing to list.
 */
export function bookshopCollectionSchema({ title, description, path, products, categories }: BookshopSchemaInput) {
  const seen = new Set<string>()
  const unique = products.filter(p => {
    if (seen.has(`id:${p.id}`) || seen.has(`slug:${p.slug}`)) return false
    seen.add(`id:${p.id}`)
    seen.add(`slug:${p.slug}`)
    return true
  })

  const entries =
    unique.length > 0
      ? unique.map(p => ({ name: p.title, url: p.affiliate_url }))
      : (categories ?? []).map(c => ({ name: c.label, url: `${BASE}${c.href}` }))

  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${BASE}${path}#webpage`,
    url: `${BASE}${path}`,
    name: title,
    description,
    ...(entries.length > 0 && {
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: entries.length,
        itemListElement: entries.map((e, i) => ({ '@type': 'ListItem', position: i + 1, name: e.name, url: e.url })),
      },
    }),
  }
}

/** JSON for a <script type="application/ld+json"> body, safe against a "</script>" in any title. */
export function jsonLdString(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}
