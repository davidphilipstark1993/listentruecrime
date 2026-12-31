import { createRequire } from 'module'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/supabase/public', () => ({ supabasePublic: {} }))

import { exactPodcastCount, roundedPodcastCount } from '@/lib/podcast-count'
import { checkoutSchema } from './checkout'
import { promotionPackages, siteSponsorTier } from './packages'

const nextConfig = createRequire(import.meta.url)('../../next.config.js')

describe('promote page', () => {
  it('sends advertisers and sponsors to the promotion page permanently', async () => {
    const all = await nextConfig.redirects()
    for (const source of ['/advertise', '/sponsor', '/sponsors']) {
      expect(all.filter((r: { source: string }) => r.source === source)).toEqual([{ source, destination: '/promote-your-podcast', permanent: true }])
    }
  })
  it('shows dollar guides close to the pound price, without changing what is charged', () => {
    expect(promotionPackages.map(p => p.pricePence)).toEqual([4900, 7500, 14900])
    const near = (usd: string, pounds: number[]) => {
      const dollars = (usd.match(/\d+/g) ?? []).map(Number)
      expect(dollars).toHaveLength(pounds.length)
      dollars.forEach((d, i) => expect(Math.abs(d / pounds[i] - 1.27)).toBeLessThan(0.03))
    }
    for (const p of promotionPackages) near(p.usd, [p.pricePence / 100])
    near(promotionPackages[0].intro!.usd, [29])
    near(siteSponsorTier.usd, [250, 350])
  })
  it('asks for a podcast or brand name', () => {
    const parsed = checkoutSchema().safeParse({ package: 'featured', podcast_name: '', podcast_ref: 'x.com', contact_name: 'A', email: 'a@x.com', start_date: '2099-01-01' })
    expect(parsed.error?.flatten().fieldErrors.podcast_name).toEqual(['Enter your podcast or brand name'])
  })
  it('counts podcasts exactly on the homepage, rounded elsewhere', () => {
    expect([exactPodcastCount(572), exactPodcastCount(1204)]).toEqual(['572', '1,204'])
    expect(roundedPodcastCount(572)).toBe('550+')
  })
})
