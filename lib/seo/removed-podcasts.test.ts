import { describe, expect, it } from 'vitest'
import { removedPodcastSlug } from './removed-podcasts'
import run from '@/data/verification/podcast-verification-2026-12.json'
import removed from '@/data/verification/removed-podcasts.json'

describe('removed podcasts', () => {
  it('matches profile and podcasts-like paths only', () => {
    const s = (removed as string[])[0]
    expect(removedPodcastSlug(`/podcasts/${s}`)).toBe(s)
    expect(removedPodcastSlug(`/podcasts-like/${s}/`)).toBe(s)
    expect(removedPodcastSlug(`/blog/${s}`)).toBeNull()
    expect(removedPodcastSlug('/podcasts/morbid')).toBeNull()
  })
  it('lists exactly the 410 removals of the verification run', () => {
    const want = run.listings.filter(l => l.removal === 410).map(l => l.slug).sort()
    expect([...(removed as string[])].sort()).toEqual(want)
  })
  it('never removes a listing a guide is written for', async () => {
    const { PODCAST_GUIDES } = await import('@/content/podcasts/guides')
    const gone = new Set(run.listings.filter(l => l.removal).map(l => l.slug))
    for (const [slug, g] of Object.entries(PODCAST_GUIDES)) {
      expect(gone.has(slug), slug).toBe(false)
      for (const c of g.compare ?? []) expect(gone.has(c.slug), `${slug} → ${c.slug}`).toBe(false)
    }
  })
})
