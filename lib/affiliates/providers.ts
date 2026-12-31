// Single source of truth for affiliate programmes. To add a programme,
// add an entry here — the admin form, URL validation, link defaults and
// disclosure wording all pick it up. No migration needed.
//
// Nothing here generates or rewrites affiliate URLs: the URL supplied in
// /admin/affiliates is rendered exactly as entered. `hostnames` only
// guards against pasting a link for the wrong programme (or a typo).

export interface AffiliateProvider {
  id: string
  name: string
  /** Default button text when a product has no link_text of its own. */
  defaultLinkText: string
  /** Hostnames an affiliate URL for this provider may point at (subdomains allowed). */
  hostnames: string[]
  /**
   * Wording the programme itself requires to appear wherever its links are
   * used, on top of our general disclosure. Providers sharing a statement
   * (e.g. Audible via Amazon Associates) are only shown it once.
   */
  requiredStatement?: string
  /**
   * Optional check that a URL looks like an affiliate link rather than an
   * ordinary product link. Advisory only — shown as a warning in admin,
   * never used to alter the URL.
   */
  looksLikeAffiliateUrl?: (url: URL) => boolean
}

const AMAZON_STATEMENT = 'As an Amazon Associate, ListenTrueCrime earns from qualifying purchases.'

// Associates links carry a tag= parameter; SiteStripe short links
// (link.amazon, and the older amzn.to / amzn.eu) resolve to one, so they
// can't be checked here.
const amazonLooksLikeAffiliate = (url: URL) =>
  url.searchParams.has('tag') || /(^|\.)amzn\.(to|eu)$/.test(url.hostname) || url.hostname === 'link.amazon'

export const AFFILIATE_PROVIDERS = {
  amazon: {
    id: 'amazon',
    name: 'Amazon',
    defaultLinkText: 'Check the latest price on Amazon',
    hostnames: ['amazon.co.uk', 'amazon.com', 'amazon.ie', 'amazon.ca', 'amazon.com.au', 'link.amazon', 'amzn.to', 'amzn.eu'],
    requiredStatement: AMAZON_STATEMENT,
    looksLikeAffiliateUrl: amazonLooksLikeAffiliate,
  },
  // Audible in the UK is paid through Amazon Associates, so it shares the
  // Amazon statement and link format.
  audible: {
    id: 'audible',
    name: 'Audible',
    defaultLinkText: 'Listen on Audible',
    hostnames: ['audible.co.uk', 'audible.com', 'amazon.co.uk', 'amazon.com', 'link.amazon', 'amzn.to', 'amzn.eu'],
    requiredStatement: AMAZON_STATEMENT,
    looksLikeAffiliateUrl: amazonLooksLikeAffiliate,
  },
} satisfies Record<string, AffiliateProvider>

export type AffiliateProviderId = keyof typeof AFFILIATE_PROVIDERS

export const AFFILIATE_PROVIDER_IDS = Object.keys(AFFILIATE_PROVIDERS) as [AffiliateProviderId, ...AffiliateProviderId[]]

export function getAffiliateProvider(id: string): AffiliateProvider | null {
  return (AFFILIATE_PROVIDERS as Record<string, AffiliateProvider>)[id] ?? null
}

export const AFFILIATE_CATEGORIES = [
  { value: 'book', label: 'Book' },
  { value: 'audiobook', label: 'Audiobook' },
  { value: 'subscription', label: 'Listening service / subscription' },
  { value: 'other', label: 'Other' },
] as const

// Amazon Associates marketplaces LTC can link to. Only the UK has a
// tracking ID today (stark0e5-21); the others exist so admin can store
// links the moment their accounts are created — no tag is ever invented.
// New Zealand has no Associates programme: NZ visitors are served the
// AU link (amazon.com.au ships to NZ). South Africa has no programme:
// ZA visitors fall back to the UK default. See AFFILIATES.md.
export const AFFILIATE_MARKETPLACES = [
  { value: 'uk', label: 'United Kingdom', host: 'amazon.co.uk' },
  { value: 'us', label: 'United States', host: 'amazon.com' },
  { value: 'ca', label: 'Canada', host: 'amazon.ca' },
  { value: 'au', label: 'Australia', host: 'amazon.com.au' },
  { value: 'ie', label: 'Ireland', host: 'amazon.ie' },
] as const

export type AffiliateMarketplace = (typeof AFFILIATE_MARKETPLACES)[number]['value']
export const AFFILIATE_MARKETPLACE_VALUES = AFFILIATE_MARKETPLACES.map(m => m.value) as [AffiliateMarketplace, ...AffiliateMarketplace[]]

export function getAffiliateMarketplace(value: string): (typeof AFFILIATE_MARKETPLACES)[number] | null {
  return AFFILIATE_MARKETPLACES.find(m => m.value === value) ?? null
}

/** Marketplace value → display label, for admin tables. */
export const AFFILIATE_MARKETPLACE_LABELS: Record<string, string> = Object.fromEntries(
  AFFILIATE_MARKETPLACES.map(m => [m.value, m.label]),
)

/**
 * Visitor country (ISO 3166-1 alpha-2, e.g. from x-vercel-ip-country)
 * to the marketplace whose link they should be served. Unknown
 * countries fall back to the UK default; NZ has no programme, so NZ
 * visitors get the AU link.
 */
export function marketplaceFromCountry(countryCode: string | null | undefined): AffiliateMarketplace {
  switch ((countryCode ?? '').toUpperCase()) {
    case 'US': return 'us'
    case 'CA': return 'ca'
    case 'AU':
    case 'NZ': return 'au'
    case 'IE': return 'ie'
    default: return 'uk'
  }
}

/**
 * Checks an affiliate URL belongs to a specific marketplace: https and
 * pointing at that marketplace's Amazon host. Returns an error message,
 * or null if valid. Never modifies the URL.
 */
export function validateMarketplaceUrl(marketplace: string, raw: string): string | null {
  const entry = getAffiliateMarketplace(marketplace)
  if (!entry) return 'Unknown marketplace'
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return 'Enter a full URL, starting https://'
  }
  if (url.protocol !== 'https:') return 'Affiliate URLs must start https://'
  const host = url.hostname.toLowerCase()
  if (host !== entry.host && !host.endsWith(`.${entry.host}`)) {
    return `This doesn't look like an ${entry.label} link (expected ${entry.host})`
  }
  return null
}

export const AFFILIATE_PAGE_TYPES = [
  { value: 'blog', label: 'Article', pathPrefix: '/blog/' },
  { value: 'podcast', label: 'Podcast page', pathPrefix: '/podcasts/' },
  { value: 'case', label: 'Case page', pathPrefix: '/cases/' },
  // Fixed routes wired up in code, e.g. /best-true-crime-podcasts
  { value: 'page', label: 'Other page', pathPrefix: '/' },
] as const

export type AffiliatePageType = (typeof AFFILIATE_PAGE_TYPES)[number]['value']
export const AFFILIATE_PAGE_TYPE_VALUES = AFFILIATE_PAGE_TYPES.map(t => t.value) as [AffiliatePageType, ...AffiliatePageType[]]

export const AFFILIATE_DISCLOSURE_PATH = '/affiliate-disclosure'

/**
 * An audiobook edition is linked to its book by slug: the audiobook of
 * `in-cold-blood` is `in-cold-blood-audiobook`. When both are live, the
 * book's card shows a "Prefer to listen?" line for the audiobook. The
 * line only appears once a real audiobook URL has been added, so the site
 * never claims an audiobook edition exists before that's confirmed.
 */
export const AUDIOBOOK_SLUG_SUFFIX = '-audiobook'

/** Shown in admin in place of an affiliate URL that hasn't been supplied yet. */
export const AFFILIATE_URL_PLACEHOLDER = 'AMAZON_AFFILIATE_URL_TO_BE_SUPPLIED'

/**
 * Checks an affiliate URL is https and points at one of the provider's
 * hostnames. Returns an error message, or null if valid. Never modifies
 * the URL.
 */
export function validateAffiliateUrl(providerId: string, raw: string): string | null {
  const provider = getAffiliateProvider(providerId)
  if (!provider) return 'Unknown provider'
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return 'Enter a full URL, starting https://'
  }
  if (url.protocol !== 'https:') return 'Affiliate URLs must start https://'
  const host = url.hostname.toLowerCase()
  const allowed = provider.hostnames.some(h => host === h || host.endsWith(`.${h}`))
  if (!allowed) return `This doesn't look like a ${provider.name} link (expected ${provider.hostnames.join(', ')})`
  return null
}

/** Advisory: true when the URL doesn't appear to carry affiliate tracking. */
export function affiliateUrlWarning(providerId: string, raw: string): string | null {
  const provider = getAffiliateProvider(providerId)
  if (!provider?.looksLikeAffiliateUrl) return null
  try {
    return provider.looksLikeAffiliateUrl(new URL(raw))
      ? null
      : `This looks like an ordinary ${provider.name} link, not an Associates link. Paste the link generated by ${provider.name} Associates (SiteStripe or the Associates Central link builder).`
  } catch {
    return null
  }
}

/** Distinct programme-required statements for the given providers. */
export function requiredStatementsFor(providerIds: string[]): string[] {
  const statements = providerIds
    .map(id => getAffiliateProvider(id)?.requiredStatement)
    .filter((s): s is string => Boolean(s))
  return Array.from(new Set(statements))
}

// ─── US Amazon links ─────────────────────────────────────────────────────────
// LTC's product URLs are amazon.co.uk links. A UK ASIN or ISBN-10 is not a
// safe Amazon.com product code: UK editions often 404 on amazon.com. When an
// Amazon.com Associates tag is configured (NEXT_PUBLIC_AMAZON_US_TAG), US
// visitors get:
//   1. a stored amazon.com link from affiliate_product_links, when one exists
//      (the per-region US ASIN);
//   2. otherwise a tagged amazon.com search for the title and author.
// UK ASINs are never copied onto amazon.com.

const AMAZON_TAG = /^[A-Za-z0-9-]+$/

/** Trim quotes/whitespace from an Associates tag, or null when it is unusable. */
export function cleanAmazonTag(tag: string | null | undefined): string | null {
  const cleaned = tag?.trim().replace(/^"+|"+$/g, '').trim() ?? ''
  return cleaned && AMAZON_TAG.test(cleaned) ? cleaned : null
}

function amazonHost(raw: string): string | null {
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:') return null
    return url.hostname.toLowerCase()
  } catch {
    return null
  }
}

export function isAmazonComUrl(raw: string): boolean {
  const host = amazonHost(raw)
  return host === 'amazon.com' || host === 'www.amazon.com'
}

export function isAmazonUkUrl(raw: string): boolean {
  const host = amazonHost(raw)
  return host === 'amazon.co.uk' || host === 'www.amazon.co.uk'
}

/** Title and author/creator, collapsed to a single Amazon search query. */
export function productSearchQuery(title?: string | null, creator?: string | null): string {
  return [title, creator]
    .map(part => part?.replace(/\s+/g, ' ').trim())
    .filter((part): part is string => Boolean(part))
    .join(' ')
}

/** Tagged Amazon search URL, or null when the query or tag is missing. */
export function amazonSearchUrl(
  marketplace: 'us' | 'uk',
  query: string,
  tag: string | null | undefined,
): string | null {
  const cleanedTag = cleanAmazonTag(tag)
  const q = query.replace(/\s+/g, ' ').trim()
  if (!cleanedTag || !q) return null
  const host = marketplace === 'us' ? 'www.amazon.com' : 'www.amazon.co.uk'
  return `https://${host}/s?k=${encodeURIComponent(q)}&tag=${encodeURIComponent(cleanedTag)}`
}

function taggedAmazonComUrl(raw: string, tag: string): string | null {
  if (!isAmazonComUrl(raw)) return null
  try {
    const url = new URL(raw)
    if (!url.searchParams.get('tag')) url.searchParams.set('tag', tag)
    return url.href
  } catch {
    return null
  }
}

function isUkAudibleUrl(raw: string): boolean {
  if (!isAmazonUkUrl(raw)) return false
  try {
    const path = new URL(raw).pathname.toLowerCase()
    return path.includes('/audible') || path.includes('/hz/audible')
  } catch {
    return false
  }
}

/**
 * Amazon.com destination for a UK product. Prefers a stored US link, then a
 * tagged Audible.com trial page for UK Audible URLs, then a tagged search
 * for the title and author. Never reuses a UK ASIN on amazon.com.
 */
export function resolveUsAmazonUrl(opts: {
  ukUrl: string
  usTag: string | null | undefined
  storedUsUrl?: string | null
  title?: string | null
  creator?: string | null
}): string | null {
  const tag = cleanAmazonTag(opts.usTag)
  const stored = opts.storedUsUrl?.trim()
  if (stored && isAmazonComUrl(stored)) {
    if (tag) {
      const tagged = taggedAmazonComUrl(stored, tag)
      if (tagged) return tagged
    }
    try {
      const url = new URL(stored)
      if (url.searchParams.get('tag')) return url.href
    } catch {
      // Fall through to search / Audible when the stored URL is unusable.
    }
  }

  if (!tag) return null

  if (isUkAudibleUrl(opts.ukUrl)) {
    return `https://www.amazon.com/hz/audible/mlp?tag=${encodeURIComponent(tag)}`
  }

  return amazonSearchUrl('us', productSearchQuery(opts.title, opts.creator), tag)
}

/**
 * @deprecated UK ISBN-10s are not safe Amazon.com ASINs. Kept so older
 * call sites fail closed: this no longer copies a UK product code onto
 * amazon.com. Use resolveUsAmazonUrl instead.
 */
export function deriveUsAmazonUrl(_ukUrl: string, _usTag: string | null | undefined): string | null {
  return null
}

// IANA zones used in the United States. Used only on statically cached
// pages, where the visitor's country isn't known on the server.
const US_TIME_ZONE = /^(America\/(New_York|Detroit|Chicago|Denver|Phoenix|Boise|Los_Angeles|Anchorage|Juneau|Sitka|Metlakatla|Yakutat|Nome|Adak|Menominee|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)|Pacific\/Honolulu|US\/.+)$/

export function isUsTimeZone(timeZone: string | null | undefined): boolean {
  return Boolean(timeZone && US_TIME_ZONE.test(timeZone))
}
