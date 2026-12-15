import { normalisePath } from '@/lib/redirects'

// Pages that may never carry Google ads, whatever the database says: not even an
// admin override can open them. Anything here is either not content (sign-in,
// checkout, forms), or a page whose whole point is commercial or legal.
const NEVER: RegExp[] = [
  /^\/(admin|api|auth)(\/|$)/,
  /^\/shop(\/|$)/,
  /^\/bookshop(\/|$)/,
  /^\/promote-your-podcast(\/|$)/,
  /^\/newsletter\/confirmed$/,
  /^\/(ad-preview|subscribe|contact|privacy|cookies|terms|affiliate-disclosure|badge|browse|rate|search)(\/|$)/,
  /^\/podcasts-like\//,
  /^\/blog\/(tag|category)\//,
]

export function isNeverAdsPath(path: string): boolean {
  const p = normalisePath(path)
  return NEVER.some(re => re.test(p))
}
