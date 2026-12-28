import { describe, expect, it } from 'vitest'
const config = require('../../next.config.js')

const patterns: { hostname: string }[] = config.images.remotePatterns
const allowed = (host: string) => patterns.some(({ hostname: p }) =>
  p.startsWith('**.') ? host.endsWith(p.slice(2)) : host === p)

// Artwork hosts seen on published podcasts. next/image answers 400 for any host
// missing from remotePatterns, which showed up as broken images in the crawl.
describe('next/image remote hosts', () => {
  it.each([
    'megaphone-images.spotifycdn.com',
    'd3wo5wojvuv7l.cloudfront.net',
    'is1-ssl.mzstatic.com',
    'storage.buzzsprout.com',
    'www.cbc.ca',
    'i.scdn.co',
  ])('allows %s', host => expect(allowed(host)).toBe(true))
})
