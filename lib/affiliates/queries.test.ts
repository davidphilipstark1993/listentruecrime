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

  it('derives an amazon.com link from a UK ISBN link when a US tag is set', async () => {
    vi.stubEnv('NEXT_PUBLIC_AMAZON_US_TAG', ' "ltc-us-20\\n" ')
    const [p] = await resolveMarketplaceLinks([row('in-cold-blood')], 'us')
    expect(p.affiliate_url).toBe('https://www.amazon.com/dp/0141182571?tag=ltc-us-20')
    expect(p.marketplace).toBe('us')
  })

  it('keeps the UK link when no US tag is set', async () => {
    vi.stubEnv('NEXT_PUBLIC_AMAZON_US_TAG', '')
    const [p] = await resolveMarketplaceLinks([row('in-cold-blood')], 'us')
    expect(p.affiliate_url).toBe('https://www.amazon.co.uk/dp/0141182571?tag=stark0e5-21')
    expect(p.marketplace).toBe('uk')
  })

  it('keeps the UK link for URLs it cannot safely convert', async () => {
    vi.stubEnv('NEXT_PUBLIC_AMAZON_US_TAG', 'ltc-us-20')
    const urls = [
      'https://www.amazon.co.uk/gp/search?keywords=true+crime&tag=stark0e5-21', // no ASIN
      'https://www.amazon.co.uk/dp/B0CX12ABCD?tag=stark0e5-21', // Kindle/Audible ASIN, marketplace-specific
      'https://amzn.eu/d/abc123', // short link
      'https://www.amazon.com/dp/0141182571?tag=other-20', // not a UK link
    ]
    const out = await resolveMarketplaceLinks(urls.map((u, i) => row(`p${i}`, { affiliate_url: u })), 'us')
    expect(out.map(p => p.affiliate_url)).toEqual(urls)
    expect(out.every(p => p.marketplace === 'uk')).toBe(true)
  })

  it('prefers a stored marketplace link over a derived one', async () => {
    vi.stubEnv('NEXT_PUBLIC_AMAZON_US_TAG', 'ltc-us-20')
    result = { data: [{ product_id: 'id-in-cold-blood', affiliate_url: 'https://www.amazon.com/dp/0679745580?tag=stored-20' }], error: null }
    const [p] = await resolveMarketplaceLinks([row('in-cold-blood')], 'us')
    expect(p.affiliate_url).toBe('https://www.amazon.com/dp/0679745580?tag=stored-20')
    expect(p.marketplace).toBe('us')
  })

  it('never derives links for UK visitors', async () => {
    vi.stubEnv('NEXT_PUBLIC_AMAZON_US_TAG', 'ltc-us-20')
    const [p] = await resolveMarketplaceLinks([row('in-cold-blood')], 'uk')
    expect(p.affiliate_url).toContain('amazon.co.uk')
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
