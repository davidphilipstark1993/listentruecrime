// Which Audible free-trial link a visitor gets, and the guarantee that it is tagged.
//
// NEXT_PUBLIC_AUDIBLE_UK_URL / _US_URL may hold any Amazon trial page. If the value has
// no Associates tag, ours is added; an http:// Amazon address is upgraded to https. A US
// link with no tag available (NEXT_PUBLIC_AMAZON_US_TAG unset) is dropped, and US
// visitors get the tagged UK link instead: an untagged link never ships.

/** Amazon.co.uk Associates tracking id. */
export const AMAZON_UK_TAG = 'stark0e5-21'

export const DEFAULT_AUDIBLE_UK_URL = 'https://www.amazon.co.uk/hz/audible/mlp'
export const DEFAULT_AUDIBLE_US_URL = 'https://www.amazon.com/hz/audible/mlp'

export interface AudibleLink {
  href: string
  marketplace: 'uk' | 'us'
}

const clean = (v: string | null | undefined) => (v ?? '').trim().replace(/^"+|"+$/g, '').trim()

const HOSTS = {
  uk: ['amazon.co.uk', 'www.amazon.co.uk'],
  us: ['amazon.com', 'www.amazon.com'],
} as const

/** SiteStripe short links carry their tag inside the redirect, so they are used as entered. */
const SHORT_LINK_HOSTS = ['amzn.to', 'amzn.eu', 'link.amazon']

/** The URL with an Associates tag, or null when it isn't an Amazon link or can't be tagged. */
export function taggedAmazonUrl(raw: string, marketplace: 'uk' | 'us', tag: string | null | undefined): string | null {
  let url: URL
  try {
    url = new URL(clean(raw))
  } catch {
    return null
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  url.protocol = 'https:'
  if (SHORT_LINK_HOSTS.includes(url.hostname)) return url.href
  if (!(HOSTS[marketplace] as readonly string[]).includes(url.hostname)) return null
  if (url.searchParams.get('tag')) return url.href
  const t = clean(tag)
  if (!/^[A-Za-z0-9-]+$/.test(t)) return null
  url.searchParams.set('tag', t)
  return url.href
}

/** US visitors get the tagged US link when there is one; everyone else, and every fallback, the tagged UK link. */
export function pickAudibleLink(isUs: boolean, env: { uk?: string; us?: string; usTag?: string }): AudibleLink {
  if (isUs) {
    const us = taggedAmazonUrl(env.us ?? '', 'us', env.usTag) ?? taggedAmazonUrl(DEFAULT_AUDIBLE_US_URL, 'us', env.usTag)
    if (us) return { href: us, marketplace: 'us' }
  }
  const uk = taggedAmazonUrl(env.uk ?? '', 'uk', AMAZON_UK_TAG) ?? taggedAmazonUrl(DEFAULT_AUDIBLE_UK_URL, 'uk', AMAZON_UK_TAG)!
  return { href: uk, marketplace: 'uk' }
}
