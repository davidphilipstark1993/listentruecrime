/**
 * Official Listen True Crime profiles, used for Organization.sameAs and the footer.
 * Only profiles the owner has confirmed are listed. Checked 1 Nov 2026:
 *   - Instagram: the "Listen True Crime" account, which links to listentruecrime.com
 *   - X: @ListenTrueCrime
 *   - Facebook: no public page at /listentruecrime ("content isn't available")
 *   - YouTube: @listentruecrime is an unrelated channel; TikTok: no such account
 * Add a URL here only once the profile exists and belongs to the site.
 */
export const SOCIAL_PROFILES: readonly string[] = [
  'https://www.instagram.com/listentruecrime',
  'https://x.com/ListenTrueCrime',
]

export const SOCIAL_LINKS = [
  { href: 'https://www.instagram.com/listentruecrime', label: 'Instagram' },
  { href: 'https://x.com/ListenTrueCrime', label: 'X' },
] as const
