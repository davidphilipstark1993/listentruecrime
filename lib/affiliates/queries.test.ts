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

import { getAffiliateProductsForPage } from './queries'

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
