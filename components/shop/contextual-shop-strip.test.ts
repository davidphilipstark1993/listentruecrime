import { afterEach, describe, expect, it, vi } from 'vitest'

const getAllProducts = vi.fn(async () => [])
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))
vi.mock('@/lib/shop/catalogue', () => ({ getAllProducts: () => getAllProducts() }))

import type { PublicProduct } from '@/lib/shop/types'
import { ContextualShopStrip, pickStripProducts, withShopUtm } from './contextual-shop-strip'

const product = (id: string, isFeatured: boolean) => ({ id, slug: id, isFeatured }) as unknown as PublicProduct

describe('ContextualShopStrip', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    getAllProducts.mockClear()
  })

  it.each([undefined, '', 'false', 'yes'])('renders nothing, without reading the catalogue, when NEXT_PUBLIC_SHOP_ENABLED is %s', async value => {
    vi.stubEnv('NEXT_PUBLIC_SHOP_ENABLED', value as string)
    await expect(ContextualShopStrip({ source: 'blog' })).resolves.toBeNull()
    expect(getAllProducts).not.toHaveBeenCalled()
  })

  it('renders nothing when the shop is on but has no published products', async () => {
    vi.stubEnv('NEXT_PUBLIC_SHOP_ENABLED', 'true')
    await expect(ContextualShopStrip({ source: 'podcast' })).resolves.toBeNull()
  })
})

describe('pickStripProducts', () => {
  it('prefers featured products', () => {
    const all = [product('a', false), product('b', true), product('c', true), product('d', true), product('e', true)]
    expect(pickStripProducts(all).map(p => p.id)).toEqual(['b', 'c', 'd'])
  })

  it('tops up from the rest of the range when fewer than three are featured', () => {
    const all = [product('a', false), product('b', true), product('c', false), product('d', false)]
    expect(pickStripProducts(all).map(p => p.id)).toEqual(['b', 'a', 'c'])
  })
})

describe('withShopUtm', () => {
  it('tags links with the page type', () => {
    expect(withShopUtm('/shop', 'podcasts-like')).toBe('/shop?utm_source=ltc_site&utm_medium=contextual_strip&utm_campaign=podcasts-like')
    expect(withShopUtm('/shop', 'best-hub')).toBe('/shop?utm_source=ltc_site&utm_medium=contextual_strip&utm_campaign=best-hub')
    expect(withShopUtm('/shop?x=1', 'blog')).toBe('/shop?x=1&utm_source=ltc_site&utm_medium=contextual_strip&utm_campaign=blog')
  })
})
