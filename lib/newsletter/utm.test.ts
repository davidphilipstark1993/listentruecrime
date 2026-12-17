import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanUtm, utmFromSearch } from './utm'

describe('cleanUtm', () => {
  it('keeps only the three tags, trimmed and capped', () => {
    expect(cleanUtm({ utm_source: ' facebook ', utm_medium: 'x'.repeat(500), utm_campaign: 'nov\u0000', utm_term: 'no', email: 'a@b.c' }))
      .toEqual({ utm_source: 'facebook', utm_medium: 'x'.repeat(100), utm_campaign: 'nov' })
  })
  it('drops anything that is not a non-empty string', () => {
    for (const bad of [null, undefined, 'utm_source=x', 5, { utm_source: {}, utm_medium: 7, utm_campaign: '  ' }]) expect(cleanUtm(bad)).toEqual({})
  })
  it('reads a query string', () => {
    expect(utmFromSearch('?utm_source=insta&ref=ABC123&utm_campaign=bio%20link')).toEqual({ utm_source: 'insta', utm_campaign: 'bio link' })
  })
})

describe('currentUtm', () => {
  beforeEach(() => { vi.resetModules() })
  it('remembers the landing tags on later pages, and a newer tagged link replaces them as a set', async () => {
    const { currentUtm, rememberUtm } = await import('./utm')
    expect(currentUtm('')).toEqual({})
    rememberUtm('?utm_source=a&utm_campaign=one')
    expect(currentUtm('')).toEqual({ utm_source: 'a', utm_campaign: 'one' })
    expect(currentUtm('?utm_source=b')).toEqual({ utm_source: 'b' })
    expect(currentUtm('?page=2')).toEqual({ utm_source: 'b' })
  })
})
