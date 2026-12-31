import { describe, expect, it, vi } from 'vitest'

// podcast-count imports the Supabase client, which needs env vars at import time.
vi.mock('@/lib/supabase/public', () => ({ supabasePublic: {} }))
import { exactPodcastCount, roundedPodcastCount } from '@/lib/podcast-count'
import { promotionPackages, siteSponsorTier } from '@/lib/promotion/packages'
const nextConfig = require('../next.config.js')

describe('podcast counts', () => {
  it('shows the exact count on the homepage, with en-GB grouping', () => {
    expect(exactPodcastCount(572)).toBe('572')
    expect(exactPodcastCount(1204)).toBe('1,204')
    expect(exactPodcastCount(0)).toBe('0')
  })
  it('keeps the rounded label for titles', () => {
    expect(roundedPodcastCount(572)).toBe('550+')
  })
})

describe('promotion prices', () => {
  it('bills in GBP and shows an approximate USD figure for every tier', () => {
    const usd: Record<string, string> = { featured: '$62', newsletter: '$95', package: '$188' }
    for (const p of promotionPackages) {
      expect(p.price.startsWith('£')).toBe(true)
      expect(p.approxUsd).toBe(usd[p.id])
    }
    expect(promotionPackages.find(p => p.id === 'featured')?.pricePence).toBe(4900)
    expect(promotionPackages.find(p => p.id === 'featured')?.intro?.approxUsd).toBe('$37')
    expect(siteSponsorTier.approxUsd).toBe('$315–$440')
  })
})

describe('sponsor and advertiser redirects', () => {
  it('sends /sponsor, /sponsors and /advertise permanently to /promote-your-podcast', async () => {
    const redirects: { source: string; destination: string; permanent: boolean }[] = await nextConfig.redirects()
    for (const source of ['/sponsor', '/sponsors', '/advertise']) {
      const matches = redirects.filter(r => r.source === source)
      expect(matches).toHaveLength(1)
      expect(matches[0]).toMatchObject({ destination: '/promote-your-podcast', permanent: true })
    }
  })
})
