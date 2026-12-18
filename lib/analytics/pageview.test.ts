import { beforeEach, describe, expect, it, vi } from 'vitest'
import { sanitizePagePath, shouldCountRequest } from './pageview'

const rpc = vi.hoisted(() => vi.fn(async () => ({ error: null })))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ rpc }) }))

import { POST } from '@/app/api/analytics/pageview/route'

const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
const headers = (h: Record<string, string>) => new Headers(h)

describe('sanitizePagePath', () => {
  it('keeps ordinary page paths', () => {
    expect(sanitizePagePath('/')).toBe('/')
    expect(sanitizePagePath('/podcasts/casefile-true-crime')).toBe('/podcasts/casefile-true-crime')
    expect(sanitizePagePath('/blog/best-uk-true-crime-podcasts')).toBe('/blog/best-uk-true-crime-podcasts')
  })

  it('drops query strings and fragments, which can carry personal data', () => {
    expect(sanitizePagePath('/newsletter?email=a@b.com&token=abc')).toBe('/newsletter')
    expect(sanitizePagePath('/blog/post#comments')).toBe('/blog/post')
  })

  it('normalises trailing and repeated slashes', () => {
    expect(sanitizePagePath('/podcasts/serial/')).toBe('/podcasts/serial')
    expect(sanitizePagePath('/podcasts//serial')).toBe('/podcasts/serial')
  })

  it('never counts admin, API or framework paths', () => {
    for (const p of ['/admin', '/admin/growth', '/ADMIN/x', '/api/analytics/pageview', '/_next/static/x.js', '/auth/login']) {
      expect(sanitizePagePath(p)).toBeNull()
    }
    expect(sanitizePagePath('/administrators-guide')).toBe('/administrators-guide')
  })

  it('rejects anything that is not a same-site path', () => {
    for (const p of ['https://evil.example/x', '//evil.example/x', 'podcasts/serial', '', '   ', null, undefined, 42, {}]) {
      expect(sanitizePagePath(p)).toBeNull()
    }
  })

  it('rejects junk, traversal and oversized paths', () => {
    expect(sanitizePagePath('/<script>alert(1)</script>')).toBeNull()
    expect(sanitizePagePath('/podcasts/../admin')).toBeNull()
    expect(sanitizePagePath('/a b')).toBeNull()
    expect(sanitizePagePath('/bad%zzescape')).toBeNull()
    expect(sanitizePagePath(`/${'a'.repeat(250)}`)).toBeNull()
    expect(sanitizePagePath('/a/b/c/d/e/f/g')).toBeNull()
    expect(sanitizePagePath('/caf%C3%A9')).toBe('/caf%C3%A9')
  })
})

describe('shouldCountRequest', () => {
  it('counts an ordinary browser', () => {
    expect(shouldCountRequest(headers({ 'user-agent': CHROME, 'sec-fetch-site': 'same-origin' }))).toBe(true)
  })

  it('ignores crawlers and requests without a user agent', () => {
    expect(shouldCountRequest(headers({ 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }))).toBe(false)
    expect(shouldCountRequest(headers({ 'user-agent': 'AhrefsBot/7.0' }))).toBe(false)
    expect(shouldCountRequest(headers({}))).toBe(false)
  })

  it('ignores other sites and prefetches', () => {
    expect(shouldCountRequest(headers({ 'user-agent': CHROME, 'sec-fetch-site': 'cross-site' }))).toBe(false)
    expect(shouldCountRequest(headers({ 'user-agent': CHROME, purpose: 'prefetch' }))).toBe(false)
    expect(shouldCountRequest(headers({ 'user-agent': CHROME, 'sec-purpose': 'prefetch;prerender' }))).toBe(false)
  })
})

describe('POST /api/analytics/pageview', () => {
  beforeEach(() => rpc.mockClear())
  const post = (body: unknown, h: Record<string, string> = { 'user-agent': CHROME }) =>
    POST(new Request('https://www.listentruecrime.com/api/analytics/pageview', {
      method: 'POST', headers: h, body: typeof body === 'string' ? body : JSON.stringify(body),
    }))

  it('records one view of the cleaned path and answers 204', async () => {
    const res = await post({ path: '/podcasts/serial/?utm_source=x' })
    expect(res.status).toBe(204)
    expect(rpc).toHaveBeenCalledTimes(1)
    expect(rpc).toHaveBeenCalledWith('record_pageview', { p_path: '/podcasts/serial' })
  })

  it('stores nothing about the visitor: only the path reaches the database', async () => {
    await post({ path: '/blog/x', email: 'a@b.com', ip: '1.2.3.4' }, { 'user-agent': CHROME, 'x-forwarded-for': '1.2.3.4', cookie: 'sid=1' })
    expect(rpc.mock.calls[0]).toEqual(['record_pageview', { p_path: '/blog/x' }])
  })

  it('records nothing for bots, admin paths or bad bodies, and still answers 204', async () => {
    for (const res of await Promise.all([
      post({ path: '/podcasts/serial' }, { 'user-agent': 'Googlebot/2.1' }),
      post({ path: '/admin/growth' }),
      post('not json'),
      post({ nope: true }),
      post({ path: `/${'x'.repeat(2000)}` }),
    ])) expect(res.status).toBe(204)
    expect(rpc).not.toHaveBeenCalled()
  })
})
