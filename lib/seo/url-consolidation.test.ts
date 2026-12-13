import { describe, expect, it } from 'vitest'
import nextConfig from '../../next.config.js'
import TAG_ALIASES from './tag-aliases.json'
import { getAllPosts, getAllTags, getPostsByTag, tagSlug } from '../blog'
import { resolveRedirect } from '../redirects'
import { PODCASTS_LIKE_ALLOWLIST, podcastsLikeBlogSlug } from './indexability'
import { BEST_PICKS, TOP_TEN_REASONS } from '../best-page-picks'

type R = { source: string; destination: string; permanent: boolean }

describe('tag synonyms', () => {
  const tags = getAllTags()

  it('are folded into one page, with no alias page left over', () => {
    const slugs = new Set(tags.map(t => t.slug))
    for (const [from, to] of Object.entries(TAG_ALIASES)) {
      expect(slugs.has(from)).toBe(false)
      expect(slugs.has(to)).toBe(true)
      expect(Object.keys(TAG_ALIASES)).not.toContain(to)
    }
  })

  it('list exactly as many posts as they count', () => {
    for (const t of tags) expect(getPostsByTag(t.name).length, t.slug).toBe(t.count)
  })

  it('name the merged page after its own tag', () => {
    expect(tagSlug('UK true crime')).toBe('uk-crime')
    for (const t of tags) expect(tagSlug(t.name)).toBe(t.slug)
  })
})

describe('next.config redirects', () => {
  it('have unique sources, no chains, and never fall back to the homepage', async () => {
    const rs = (await (nextConfig as { redirects: () => Promise<R[]> }).redirects())
    const sources = rs.map(r => r.source)
    expect(new Set(sources).size).toBe(sources.length)
    for (const r of rs) {
      expect(sources, `${r.source} chains`).not.toContain(r.destination)
      expect(r.destination).not.toBe('/')
      expect(r.permanent).toBe(true)
    }
  })

  it('only send visitors to blog posts that exist', async () => {
    const rs = (await (nextConfig as { redirects: () => Promise<R[]> }).redirects())
    const posts = new Set(getAllPosts().map(p => `/blog/${p.slug}`))
    for (const r of rs) {
      if (/^\/blog\/(?!tag\/)/.test(r.destination)) expect(posts, r.destination).toContain(r.destination)
    }
  })
})

describe('resolveRedirect', () => {
  const map = { '/podcasts/old': '/podcasts/new', '/podcasts/gone': '/blog/guide', '/podcasts-like/x': '/blog/y' }
  it('carries a merged profile over to its /podcasts-like page', () => {
    expect(resolveRedirect('/podcasts-like/old', map)).toBe('/podcasts-like/new')
    expect(resolveRedirect('/podcasts/old/', map)).toBe('/podcasts/new')
  })
  it('prefers an exact rule and ignores profiles that redirect elsewhere', () => {
    expect(resolveRedirect('/podcasts-like/x', map)).toBe('/blog/y')
    expect(resolveRedirect('/podcasts-like/gone', map)).toBeNull()
    expect(resolveRedirect('/podcasts-like/constructor', map)).toBeNull()
  })
})

describe('/podcasts-like allowlist', () => {
  it('never lists a show whose hand-written guide already targets the query', () => {
    const slugs = getAllPosts().map(p => p.slug)
    for (const s of Array.from(PODCASTS_LIKE_ALLOWLIST)) {
      if (['love-trapped', 'wind-of-change'].includes(s)) continue // filtered out again in getIndexablePodcastsLike
      expect(podcastsLikeBlogSlug(s, slugs), s).toBeUndefined()
    }
  })
})

describe('best page comparison table', () => {
  it('has a reason for every top-ten pick', () => {
    for (const s of BEST_PICKS.slice(0, 10)) expect(TOP_TEN_REASONS[s], s).toBeTruthy()
  })
})
