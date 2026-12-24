import { describe, expect, it } from 'vitest'
import { pickAudibleLink, taggedAmazonUrl } from './audible'

const tagOf = (u: string) => new URL(u).searchParams.get('tag')

describe('pickAudibleLink', () => {
  // The values found in production on 23 Dec 2026: an untagged http UK link and an untagged US one.
  const live = { uk: 'http://www.amazon.co.uk/dp/B00OPA2XFG', us: 'https://www.amazon.com/hz/audible/mlp', usTag: 'ltc-us-20' }

  it('tags the US link for US visitors', () =>
    expect(pickAudibleLink(true, live)).toEqual({ href: 'https://www.amazon.com/hz/audible/mlp?tag=ltc-us-20', marketplace: 'us' }))
  it('gives everyone else the UK link, tagged and on https', () =>
    expect(pickAudibleLink(false, live)).toEqual({ href: 'https://www.amazon.co.uk/dp/B00OPA2XFG?tag=stark0e5-21', marketplace: 'uk' }))
  it('falls back to the tagged UK link when there is no US tag', () => {
    for (const usTag of [undefined, '', ' "" ', 'bad tag']) {
      const link = pickAudibleLink(true, { ...live, usTag })
      expect(link.marketplace).toBe('uk')
      expect(tagOf(link.href)).toBe('stark0e5-21')
    }
  })
  it('still works, tagged, with nothing configured', () => {
    for (const isUs of [true, false]) expect(pickAudibleLink(isUs, {}).href).toBe('https://www.amazon.co.uk/hz/audible/mlp?tag=stark0e5-21')
    expect(tagOf(pickAudibleLink(true, { usTag: 'ltc-us-20' }).href)).toBe('ltc-us-20')
  })
})

describe('taggedAmazonUrl', () => {
  it('keeps a tag that is already there', () =>
    expect(tagOf(taggedAmazonUrl('https://www.amazon.com/x?tag=other-20', 'us', 'ltc-us-20')!)).toBe('other-20'))
  it('leaves Associates short links alone', () =>
    expect(taggedAmazonUrl('https://amzn.to/abc', 'us', '')).toBe('https://amzn.to/abc'))
  it('rejects other sites, the wrong marketplace and nonsense', () => {
    for (const u of ['https://example.com/', 'https://www.amazon.co.uk/x', 'https://amazon.com.evil.test/', 'javascript:alert(1)', ''])
      expect(taggedAmazonUrl(u, 'us', 'ltc-us-20'), u).toBeNull()
  })
})
