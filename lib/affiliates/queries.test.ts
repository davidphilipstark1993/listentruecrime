import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Result = { data: unknown; error: { message: string } | null }
let result: Result
const createAdminClient = vi.fn((_options?: { headers?: Record<string, string> }) => ({
  from: () => {
    // Chainable query builder: every filter returns itself, awaiting it gives `result`.
    const builder: Record<string, unknown> = {
      then: (resolve: (r: Result) => unknown) => Promise.resolve(result).then(resolve),
    }
    for (const m of ['select', 'eq', 'in', 'not', 'order']) builder[m] = () => builder
    return builder
  },
}))
vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: (options?: { headers?: Record<string, string> }) => createAdminClient(options),
}))

import {
  getAffiliateProductsForPage,
  getFallbackAffiliateProducts,
  resolveMarketplaceLinks,
  resolveVisitorMarketplace,
  type PublicRow,
} from './queries'

describe('getAffiliateProductsForPage', () => {
  beforeEach(() => {
    createAdminClient.mockClear()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('keys reads to the deployment, so a new build never reuses the last one’s cached rows', async () => {
    result = { data: [], error: null }
    vi.stubEnv('VERCEL_DEPLOYMENT_ID', 'dpl_a')
    await getAffiliateProductsForPage('page', 'bookshop')
    vi.stubEnv('VERCEL_DEPLOYMENT_ID', 'dpl_b')
    await getAffiliateProductsForPage('page', 'bookshop')
    const keys = createAdminClient.mock.calls.map(([options]) => options?.headers?.['x-ltc-deployment'])
    expect(new Set(keys)).toEqual(new Set(['dpl_a', 'dpl_b']))
  })

  it('logs a failed read and returns nothing by default', async () => {
    result = { data: null, error: { message: 'timeout' } }
    await expect(getAffiliateProductsForPage('blog', 'x')).resolves.toEqual({ products: [], note: null })
    expect(console.error).toHaveBeenCalled()
  })

  it('throws on a failed read when asked, so an empty shelf is never cached', async () => {
    result = { data: null, error: { message: 'timeout' } }
    await expect(getAffiliateProductsForPage('page', 'bookshop', 'uk', { throwOnError: true })).rejects.toThrow('timeout')
  })

  it('treats a genuinely empty shelf as empty, not as an error', async () => {
    result = { data: [], error: null }
    await expect(getAffiliateProductsForPage('page', 'bookshop', 'uk', { throwOnError: true })).resolves.toEqual({ products: [], note: null })
  })
})

function row(slug: string, overrides: Partial<PublicRow> = {}): PublicRow {
  return {
    id: `id-${slug}`,
    slug,
    provider: 'amazon',
    title: slug,
    creator: null,
    description: null,
    affiliate_url: 'https://www.amazon.co.uk/dp/0141182571?tag=stark0e5-21',
    link_text: null,
    image_url: null,
    category: 'book',
    disclosure_required: true,
    ...overrides,
  } as PublicRow
}

describe('resolveVisitorMarketplace', () => {
  it.each([
    ['US', 'us'],
    ['CA', 'ca'],
    ['AU', 'au'],
    ['IE', 'ie'],
    ['us', 'us'],
    ['GB', 'uk'],
    [null, 'uk'],
    [undefined, 'uk'],
    ['', 'uk'],
    ['ZZ', 'uk'],
    ['DE', 'uk'],
  ])('%s → %s', (country, marketplace) => {
    expect(resolveVisitorMarketplace(country)).toBe(marketplace)
  })
})

describe('resolveMarketplaceLinks for US visitors', () => {
  beforeEach(() => {
    result = { data: [], error: null } // no stored affiliate_product_links rows
  })
  afterEach(() => vi.unstubAllEnvs())

  it('sends US visitors to a tagged amazon.com search, never the UK ASIN', async () => {
    vi.stubEnv('NEXT_PUBLIC_AMAZON_US_TAG', ' "ltc-us-20\\n" ')
    const [p] = await resolveMarketplaceLinks([row('in-cold-blood', { title: 'In Cold Blood', creator: 'Truman Capote' })], 'us')
    expect(p.affiliate_url).toBe('https://www.amazon.com/s?k=In%20Cold%20Blood%20Truman%20Capote&tag=ltc-us-20')
    expect(p.affiliate_url).not.toContain('0141182571')
    expect(p.marketplace).toBe('us')
  })

  it('keeps the UK link when no US tag is set', async () => {
    vi.stubEnv('NEXT_PUBLIC_AMAZON_US_TAG', '')
    const [p] = await resolveMarketplaceLinks([row('in-cold-blood')], 'us')
    expect(p.affiliate_url).toBe('https://www.amazon.co.uk/dp/0141182571?tag=stark0e5-21')
    expect(p.marketplace).toBe('uk')
  })

  it('never copies a UK Kindle, search or short-link ASIN onto amazon.com', async () => {
    vi.stubEnv('NEXT_PUBLIC_AMAZON_US_TAG', 'ltc-us-20')
    const products = [
      row('search', { title: 'True Crime', affiliate_url: 'https://www.amazon.co.uk/gp/search?keywords=true+crime&tag=stark0e5-21' }),
      row('kindle', { title: 'Kindle Title', creator: 'A Writer', affiliate_url: 'https://www.amazon.co.uk/dp/B0CX12ABCD?tag=stark0e5-21' }),
      row('short', { title: 'Short Link Book', affiliate_url: 'https://amzn.eu/d/abc123' }),
    ]
    const out = await resolveMarketplaceLinks(products, 'us')
    expect(out.every(p => p.marketplace === 'us')).toBe(true)
    expect(out.every(p => p.affiliate_url.startsWith('https://www.amazon.com/s?'))).toBe(true)
    expect(out.some(p => p.affiliate_url.includes('B0CX12ABCD'))).toBe(false)
  })

  it('prefers a stored US ASIN over a search fallback', async () => {
    vi.stubEnv('NEXT_PUBLIC_AMAZON_US_TAG', 'ltc-us-20')
    result = { data: [{ product_id: 'id-in-cold-blood', affiliate_url: 'https://www.amazon.com/dp/0679745580?tag=stored-20' }], error: null }
    const [p] = await resolveMarketplaceLinks([row('in-cold-blood')], 'us')
    expect(p.affiliate_url).toBe('https://www.amazon.com/dp/0679745580?tag=stored-20')
    expect(p.marketplace).toBe('us')
  })

  it('keeps UK visitors on amazon.co.uk and attaches a US search URL', async () => {
    vi.stubEnv('NEXT_PUBLIC_AMAZON_US_TAG', 'ltc-us-20')
    const [p] = await resolveMarketplaceLinks([row('in-cold-blood', { title: 'In Cold Blood', creator: 'Truman Capote' })], 'uk')
    expect(p.affiliate_url).toContain('amazon.co.uk')
    expect(p.marketplace).toBe('uk')
    expect(p.us_affiliate_url).toBe('https://www.amazon.com/s?k=In%20Cold%20Blood%20Truman%20Capote&tag=ltc-us-20')
  })
})

describe('getFallbackAffiliateProducts', () => {
  it('returns featured books, skipping slugs already shown inline', async () => {
    result = {
      data: [row('a'), row('b'), row('c'), row('d'), row('kindle-unlimited', { category: 'subscription' })],
      error: null,
    }
    const products = await getFallbackAffiliateProducts('uk', 3, ['b'])
    expect(products.map(p => p.slug)).toEqual(['a', 'c', 'd'])
  })

  it('defaults to three', async () => {
    result = { data: [row('a'), row('b'), row('c'), row('d')], error: null }
    expect(await getFallbackAffiliateProducts()).toHaveLength(3)
  })

  it('returns nothing when the featured read fails', async () => {
    result = { data: null, error: { message: 'timeout' } }
    expect(await getFallbackAffiliateProducts('uk', 3)).toEqual([])
  })
})
