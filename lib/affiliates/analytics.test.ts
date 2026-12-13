import { describe, expect, it } from 'vitest'
import { clicksByCategory, monetisedPages, placementPath, zeroClickPages } from './analytics'
import type { AffiliatePlacement, AffiliateProduct } from '@/lib/types/database'

function product(partial: Partial<AffiliateProduct>): AffiliateProduct {
  return {
    id: 'p1',
    slug: 'a-book',
    provider: 'amazon',
    title: 'A Book',
    category: 'book',
    active: true,
    affiliate_url: 'https://www.amazon.co.uk/dp/0000000000?tag=example-21',
    ...partial,
  } as AffiliateProduct
}

function placement(partial: Partial<AffiliatePlacement>): AffiliatePlacement {
  return { id: 'pl1', product_id: 'p1', page_type: 'blog', page_key: 'an-article', position: 0, ...partial } as AffiliatePlacement
}

describe('placementPath', () => {
  it('maps each page type to its public path', () => {
    expect(placementPath(placement({ page_type: 'blog', page_key: 'an-article' }))).toBe('/blog/an-article')
    expect(placementPath(placement({ page_type: 'podcast', page_key: 'a-show' }))).toBe('/podcasts/a-show')
    expect(placementPath(placement({ page_type: 'case', page_key: 'a-case' }))).toBe('/cases/a-case')
  })

  it('maps fixed-page keys, including bookshop shelves', () => {
    expect(placementPath(placement({ page_type: 'page', page_key: 'bookshop' }))).toBe('/bookshop')
    expect(placementPath(placement({ page_type: 'page', page_key: 'bookshop-games' }))).toBe('/bookshop/games')
    expect(placementPath(placement({ page_type: 'page', page_key: 'category-cold-cases' }))).toBe('/category/cold-cases')
    expect(placementPath(placement({ page_type: 'page', page_key: 'best-true-crime-podcasts' }))).toBe('/best-true-crime-podcasts')
  })
})

describe('monetisedPages / zeroClickPages', () => {
  const products = [
    product({ id: 'p1', slug: 'a-book' }),
    product({ id: 'p2', slug: 'a-game', category: 'other' }),
    product({ id: 'p3', slug: 'inactive-book', active: false }),
  ]
  const placements = [
    placement({ id: 'pl1', product_id: 'p1', page_type: 'blog', page_key: 'an-article' }),
    placement({ id: 'pl2', product_id: 'p2', page_type: 'page', page_key: 'bookshop-games' }),
    placement({ id: 'pl3', product_id: 'p3', page_type: 'blog', page_key: 'quiet-article' }),
  ]
  const inlineUsage = { 'a-book': ['another-article'], 'inactive-book': ['quiet-article'] }

  it('counts only live products, from placements and inline use', () => {
    const pages = monetisedPages(products, placements, inlineUsage)
    expect(pages.map(p => p.path).sort()).toEqual(['/blog/an-article', '/blog/another-article', '/bookshop/games'])
  })

  it('finds monetised pages with no clicks', () => {
    const pages = monetisedPages(products, placements, inlineUsage)
    const zero = zeroClickPages(pages, new Set(['/blog/an-article']))
    expect(zero.map(p => p.path).sort()).toEqual(['/blog/another-article', '/bookshop/games'])
  })
})

describe('clicksByCategory', () => {
  it('tallies by the clicked product category', () => {
    const clicks = [{ product_slug: 'a-book' }, { product_slug: 'a-book' }, { product_slug: 'a-game' }, { product_slug: null }]
    const products = [product({ slug: 'a-book', category: 'book' }), product({ slug: 'a-game', category: 'other' })]
    expect(clicksByCategory(clicks, products, { book: 'Book', other: 'Other' })).toEqual([
      ['Book', 2],
      ['Other', 1],
      ['(unmanaged link)', 1],
    ])
  })
})
