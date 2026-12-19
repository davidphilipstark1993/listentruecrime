import { describe, expect, it } from 'vitest'
import { extractAffiliateSlugs, isSubscriptionProduct, needsFallbackBooks } from './mdx'

describe('needsFallbackBooks', () => {
  it('shows fallback books when the article has no products at all', () => {
    expect(needsFallbackBooks([], 0)).toBe(true)
  })

  it('ignores the inline Audible membership box', () => {
    const mdx = 'Intro\n\n<FurtherReading slugs="audible-membership" />\n'
    expect(extractAffiliateSlugs(mdx)).toEqual(['audible-membership'])
    expect(needsFallbackBooks([{ slug: 'audible-membership', category: 'subscription' }], 0)).toBe(true)
    // Even if the product row has no category set
    expect(needsFallbackBooks([{ slug: 'audible-membership', category: null }], 0)).toBe(true)
  })

  it('ignores any subscription-category product', () => {
    expect(needsFallbackBooks([{ slug: 'some-listening-service', category: 'subscription' }], 0)).toBe(true)
  })

  it('skips fallback when the article places a book or audiobook inline', () => {
    expect(needsFallbackBooks([{ slug: 'audible-membership', category: 'subscription' }, { slug: 'helter-skelter', category: 'book' }], 0)).toBe(false)
    expect(needsFallbackBooks([{ slug: 'in-cold-blood-audiobook', category: 'audiobook' }], 0)).toBe(false)
  })

  it('skips fallback when the article has section placements', () => {
    expect(needsFallbackBooks([], 2)).toBe(false)
    expect(needsFallbackBooks([{ slug: 'audible-membership', category: 'subscription' }], 1)).toBe(false)
  })

  it('accepts a Map iterator, as the page passes one', () => {
    const inline = new Map([['audible-membership', { slug: 'audible-membership', category: 'subscription' }]])
    expect(needsFallbackBooks(inline.values(), 0)).toBe(true)
  })
})

describe('isSubscriptionProduct', () => {
  it('treats books as non-subscriptions', () => {
    expect(isSubscriptionProduct({ slug: 'helter-skelter', category: 'book' })).toBe(false)
  })
})
