// One place for every Google AdSense setting. Nothing else in the codebase may
// contain a publisher ID (lib/adsense/adsense.test.ts checks that, and that
// public/ads.txt names the same account).

/** The account David confirmed on 1 Dec 2026 (PR #113). */
export const ADSENSE_PUBLISHER_ID = 'pub-3492700280933184'
export const ADSENSE_CLIENT = `ca-${ADSENSE_PUBLISHER_ID}`

/** Certification authority ID Google publishes for its ads.txt line. */
export const GOOGLE_TAG_ID = 'f08c47fec0942fa0'

/**
 * Set NEXT_PUBLIC_GOOGLE_CMP=on once a European regulations message is PUBLISHED in
 * AdSense > Privacy & messaging. It switches the site's own cookie banner off and
 * takes every consent answer from Google's certified CMP instead. Turning it on
 * before the message exists is safe but leaves European visitors with no ads and
 * no analytics, because nobody is ever asked.
 */
export const googleCmpEnabled = () => process.env.NEXT_PUBLIC_GOOGLE_CMP === 'on'
