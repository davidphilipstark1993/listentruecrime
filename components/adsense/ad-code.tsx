import { ADSENSE_CLIENT } from '@/lib/adsense/config'
import { contentHash } from '@/lib/adsense/hash'
import { pageMayLoadAds } from '@/lib/adsense/queries'

/**
 * The only place Google ad code enters the site. A page opts in by rendering this
 * with its own path and the text it was assessed on; the server then emits the
 * AdSense script only if that page is eligible (lib/adsense/eligibility.ts).
 *
 * Pages that never render it (admin, checkout, sign-in, errors, forms) cannot carry
 * Google ads. The HTML is the same for visitors and for Google's crawlers.
 */
export async function AdCode({ path, text }: { path: string; text: string }) {
  if (!(await pageMayLoadAds(path, contentHash(text)))) return null
  return (
    <script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
      crossOrigin="anonymous"
    />
  )
}
