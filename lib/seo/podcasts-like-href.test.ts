import { describe, expect, it, vi } from 'vitest'
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }))
import { podcastsLikeBlogSlug, podcastsLikeHref } from './indexability'

const posts = ['podcasts-like-serial', 'podcasts-like-casefile', 'podcasts-like-love-trapped', 'best-cult-podcasts']

describe('podcastsLikeHref', () => {
  it('points at the hand-written post when one covers the show', () => {
    expect(podcastsLikeHref('love-trapped', posts)).toBe('/blog/podcasts-like-love-trapped')
    expect(podcastsLikeHref('casefile-true-crime', posts)).toBe('/blog/podcasts-like-casefile')
  })

  it('does not prefix-match different shows onto a post', () => {
    expect(podcastsLikeBlogSlug('serial-killers', posts)).toBeUndefined()
    expect(podcastsLikeHref('casefile-presents-ada', posts)).toBe('/podcasts-like/casefile-presents-ada')
  })
})
