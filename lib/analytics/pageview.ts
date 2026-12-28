import { isBot } from '@/lib/ads/track'

// First-party, cookie-less page counting (see app/api/analytics/pageview).
// Pure helpers so the rules are unit-tested. Nothing here reads or keeps an
// IP address, cookie, user agent or any other visitor identifier: the user
// agent is only looked at to turn crawlers away, then forgotten.

/** Sections never counted: private, technical or not pages at all. */
const EXCLUDED_PREFIXES = ['/admin', '/api', '/_next', '/auth', '/advertiser']

const MAX_PATH_LENGTH = 200
const MAX_SEGMENTS = 6
// Unreserved URL characters plus percent-escapes; anything else is junk or an attack.
const SAFE_PATH_RE = /^\/[A-Za-z0-9\-._~%/]*$/

/**
 * Normalises a page path for storage, or returns null if it must not be
 * counted. Drops any query string or fragment (they can carry personal data
 * such as email tokens), collapses duplicate and trailing slashes, and
 * rejects anything that isn't a plausible page on this site.
 */
export function sanitizePagePath(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  let path = raw.trim().split(/[?#]/)[0]
  if (!path.startsWith('/') || path.startsWith('//')) return null // only same-site paths, never URLs
  path = path.replace(/\/{2,}/g, '/')
  if (path.length > 1) path = path.replace(/\/+$/, '')
  if (path.length > MAX_PATH_LENGTH || !SAFE_PATH_RE.test(path)) return null
  if (/%(?![0-9A-Fa-f]{2})/.test(path)) return null
  if (path.split('/').filter(Boolean).length > MAX_SEGMENTS) return null
  if (path.split('/').some(s => s === '.' || s === '..')) return null
  const lower = path.toLowerCase()
  if (EXCLUDED_PREFIXES.some(p => lower === p || lower.startsWith(`${p}/`))) return null
  return path
}

/**
 * Whether a request should be counted at all. Crawlers, prefetches and
 * requests from other sites are not page views.
 */
export function shouldCountRequest(headers: Pick<Headers, 'get'>): boolean {
  if (isBot(headers.get('user-agent'))) return false
  if (headers.get('sec-fetch-site') === 'cross-site') return false
  const purpose = (headers.get('purpose') ?? headers.get('sec-purpose') ?? '').toLowerCase()
  if (purpose.includes('prefetch') || purpose.includes('prerender')) return false
  return true
}
