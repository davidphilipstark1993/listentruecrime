import { googleCmpEnabled } from '@/lib/adsense/config'

/**
 * First script in <head>. Tells every Google tag that consent is denied until the
 * consent manager says otherwise, and holds ad requests so an eligible page makes
 * none in the meantime. With Google's own CMP on, Google holds requests itself.
 */
export function ConsentDefaults() {
  const js = [
    'window.dataLayer=window.dataLayer||[];',
    'window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};',
    "window.gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});",
    googleCmpEnabled() ? '' : '(window.adsbygoogle=window.adsbygoogle||[]).pauseAdRequests=1;',
  ].join('')
  return <script dangerouslySetInnerHTML={{ __html: js }} />
}
