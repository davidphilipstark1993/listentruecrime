import { describe, expect, it } from 'vitest'
import { BASE } from '@/lib/seo/config'
import { bookshopCollectionSchema, jsonLdString } from './bookshop-schema'

const product = (id: string, slug: string, title = slug) => ({ id, slug, title, affiliate_url: `https://www.amazon.co.uk/dp/${slug}` })
const categories = [
  { href: '/bookshop/books', label: 'True Crime Books' },
  { href: '/bookshop/games', label: 'Games' },
]

describe('bookshopCollectionSchema', () => {
  it('describes the page and lists products in render order', () => {
    const s = bookshopCollectionSchema({
      title: 'Bookshop',
      description: 'Books',
      path: '/bookshop',
      products: [product('1', 'a', 'A'), product('2', 'b', 'B')],
      categories,
    })
    expect(s['@type']).toBe('CollectionPage')
    expect(s['@id']).toBe(`${BASE}/bookshop#webpage`)
    expect(s.url).toBe(`${BASE}/bookshop`)
    expect(s.mainEntity?.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'A', url: 'https://www.amazon.co.uk/dp/a' },
      { '@type': 'ListItem', position: 2, name: 'B', url: 'https://www.amazon.co.uk/dp/b' },
    ])
    expect(s.mainEntity?.numberOfItems).toBe(2)
  })

  it('drops repeats by id or slug', () => {
    const s = bookshopCollectionSchema({
      title: 't', description: 'd', path: '/bookshop',
      products: [product('1', 'a'), product('1', 'other'), product('2', 'a'), product('3', 'c')],
    })
    expect(s.mainEntity?.itemListElement.map(e => e.name)).toEqual(['a', 'c'])
  })

  it('falls back to the shelves when there are no products, and omits the list when there is nothing', () => {
    const withShelves = bookshopCollectionSchema({ title: 't', description: 'd', path: '/bookshop', products: [], categories })
    expect(withShelves.mainEntity?.itemListElement[0]).toEqual({ '@type': 'ListItem', position: 1, name: 'True Crime Books', url: `${BASE}/bookshop/books` })
    const empty = bookshopCollectionSchema({ title: 't', description: 'd', path: '/bookshop/games', products: [] })
    expect(empty).not.toHaveProperty('mainEntity')
  })
})

describe('jsonLdString', () => {
  it('cannot close the script tag', () => {
    expect(jsonLdString({ name: '</script><b>' })).not.toContain('</script>')
    expect(JSON.parse(jsonLdString({ name: '</script>' })).name).toBe('</script>')
  })
})
