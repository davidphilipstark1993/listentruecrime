'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { GoogleAnalytics } from '@next/third-parties/google'
import { ADSENSE_PUBLISHER_ID } from '@/lib/adsense/config'
import {
  CONSENT_KEY, CONSENT_VERSION, consentFromTcf, parseStoredConsent, resolveConsent, type ConsentChoice, type TcData,
} from '@/lib/consent/config'
import { CONSENT_CHANGED_EVENT, OPEN_CONSENT_EVENT } from '@/lib/consent/client'

// Asks for, stores and applies cookie consent.
//
//  * Nothing optional runs until this component allows it: Google Analytics is not
//    loaded, and ad requests stay paused (see CONSENT_DEFAULTS_SCRIPT).
//  * UK, EEA and Swiss visitors are asked. Elsewhere analytics and ads run unless the
//    browser sends an opt-out signal, and the footer link still opens these settings.
//  * With googleCmp on, Google's certified message asks instead and this only listens.
//    Visitors our own region check places outside the UK, EEA and Switzerland don't wait for
//    it: ads are released at once, unless Google says the GDPR applies to them after all.
//  * Without it, nobody in the UK, EEA or Switzerland gets ad requests at all, whatever
//    they choose: Google requires a certified CMP there. Our banner then asks about
//    analytics only. Unknown location counts as one of those places until checked.

type AnyWindow = Window & Record<string, any>

function optOutSignal(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
  return nav.globalPrivacyControl === true || nav.doNotTrack === '1'
}

const ANALYTICS_COOKIE = /^(_ga|_gid|_gat)/
const AD_COOKIE = /^(_gcl|__gads|__gpi|__eoi)/

/** Expires Google cookies set on this domain: analytics, advertising or both. */
function clearGoogleCookies(which: { analytics: boolean; ads: boolean } = { analytics: true, ads: true }) {
  const names = document.cookie.split(';').map(c => c.split('=')[0].trim())
  const host = window.location.hostname
  const parts = host.split('.')
  const domains = ['', host, ...(parts.length > 1 ? [`.${parts.slice(-2).join('.')}`, `.${host}`] : [])]
  for (const name of names) {
    if (!((which.analytics && ANALYTICS_COOKIE.test(name)) || (which.ads && AD_COOKIE.test(name)))) continue
    for (const d of domains) document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ''}`
  }
}

export function ConsentManager({ gaId, googleCmp }: { gaId: string; googleCmp: boolean }) {
  const pathname = usePathname()
  const [consent, setConsent] = useState<ConsentChoice | null>(null)
  const [open, setOpen] = useState(false)
  const [details, setDetails] = useState(false)
  const [draft, setDraft] = useState<ConsentChoice>({ analytics: false, ads: false })
  const current = useRef<ConsentChoice | null>(null)
  // Whether this visitor is somewhere ads need Google's certified CMP. Assume so until told.
  const [regionLocked, setRegionLocked] = useState(true)
  const locked = useRef(true)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const apply = useCallback((c: ConsentChoice, settled: boolean, personalised?: boolean) => {
    const w = window as AnyWindow
    w.__ltcConsent = { ...c, settled }
    current.current = c
    const ad = c.ads ? 'granted' : 'denied'
    const personal = (personalised ?? (c.ads && !optOutSignal())) && c.ads ? 'granted' : 'denied'
    w.gtag?.('consent', 'update', {
      analytics_storage: c.analytics ? 'granted' : 'denied',
      ad_storage: ad,
      ad_user_data: personal,
      ad_personalization: personal,
    })
    const q = (w.adsbygoogle = w.adsbygoogle || [])
    if (googleCmp) {
      // Google's CMP passes the visitor's answer to AdSense itself (TCF); we only release
      // requests once it has answered, or said consent does not apply here.
      q.pauseAdRequests = c.ads ? 0 : 1
    } else {
      if (personal === 'denied') q.requestNonPersonalizedAds = 1
      q.pauseAdRequests = c.ads && !locked.current ? 0 : 1
    }
    // Anything not allowed is removed, including cookies left from before consent was asked.
    if (!c.analytics || !c.ads) clearGoogleCookies({ analytics: !c.analytics, ads: !c.ads })
    setConsent(c)
    window.dispatchEvent(new Event(CONSENT_CHANGED_EVENT))
  }, [googleCmp])

  // Own banner: use the stored choice, and always find out whether this location needs consent.
  useEffect(() => {
    if (googleCmp) return
    let stored = null
    try { stored = parseStoredConsent(localStorage.getItem(CONSENT_KEY)) } catch {}
    if (stored) apply(resolveConsent(stored, true, false), true)
    let cancelled = false
    fetch('/api/consent-region')
      .then(r => (r.ok ? r.json() : { required: true }))
      .catch(() => ({ required: true }))
      .then((r: { required?: boolean }) => {
        if (cancelled) return
        const required = r.required !== false
        locked.current = required
        setRegionLocked(required)
        if (stored) { apply(resolveConsent(stored, true, false), true); return }
        if (current.current && (window as AnyWindow).__ltcConsent?.settled) return
        apply(resolveConsent(null, required, optOutSignal()), !required)
        if (required) setOpen(true)
      })
    return () => { cancelled = true }
  }, [apply, googleCmp])

  // Google's certified CMP: read the visitor's answer from its TCF data (__tcfapi). Its
  // Consent Mode values are not used: they report "not configured" unless Consent Mode is
  // switched on in AdSense, which must never count as a yes. Until an answer exists,
  // the consent defaults (everything denied) stay in force.
  useEffect(() => {
    if (!googleCmp) return
    const w = window as AnyWindow
    let attached = false
    let cancelled = false
    let gdprApplies = false      // Google's answer; it overrules our region check
    let answered = false         // Google has given a usable answer
    let releasedByRegion = false
    const attach = () => {
      if (attached || typeof w.__tcfapi !== 'function') return
      attached = true
      w.__tcfapi('addEventListener', 2, (tc: TcData, ok: boolean) => {
        if (!ok) return
        if (tc.gdprApplies === true) gdprApplies = true
        const c = consentFromTcf(tc, optOutSignal())
        if (c) {
          answered = true
          apply({ analytics: c.analytics, ads: c.ads }, true, c.personal)
        } else if (gdprApplies && releasedByRegion) {
          releasedByRegion = false
          apply({ analytics: false, ads: false }, false)
        }
      })
    }
    const fc = (w.googlefc = w.googlefc || {})
    fc.callbackQueue = fc.callbackQueue || []
    fc.callbackQueue.push({
      CONSENT_DATA_READY: attach,
      // Where Google says consent does not apply at all (outside the regulated regions).
      CONSENT_MODE_DATA_READY: () => {
        const v = fc.getGoogleConsentModeValues?.()
        const na = fc.ConsentModePurposeStatusEnum?.CONSENT_MODE_PURPOSE_STATUS_NOT_APPLICABLE
        if (v && na != null && v.adStoragePurposeConsentStatus === na && v.analyticsStoragePurposeConsentStatus === na) {
          const c = consentFromTcf({ gdprApplies: false }, optOutSignal())!
          apply({ analytics: c.analytics, ads: c.ads }, true, c.personal)
        }
      },
    })
    fetch('/api/consent-region')
      .then(r => (r.ok ? r.json() : { required: true }))
      .catch(() => ({ required: true }))
      .then((r: { required?: boolean }) => {
        if (cancelled || answered || gdprApplies || r.required !== false) return
        releasedByRegion = true
        const c = consentFromTcf({ gdprApplies: false }, optOutSignal())!
        apply({ analytics: c.analytics, ads: c.ads }, true, c.personal)
      })
    const timer = setInterval(attach, 500)
    const stop = setTimeout(() => clearInterval(timer), 20_000)
    const s = document.createElement('script')
    s.async = true
    s.src = `https://fundingchoicesmessages.google.com/i/${ADSENSE_PUBLISHER_ID}?ers=1`
    document.head.appendChild(s)
    return () => { cancelled = true; clearInterval(timer); clearTimeout(stop) }
  }, [apply, googleCmp])

  // "Cookie settings" in the footer and on the policy pages.
  useEffect(() => {
    const onOpen = () => {
      if (googleCmp) {
        const fc = (window as AnyWindow).googlefc
        fc?.callbackQueue?.push?.(() => fc.showRevocationMessage?.())
        return
      }
      setDraft(current.current ?? { analytics: false, ads: false })
      setDetails(true)
      setOpen(true)
      setTimeout(() => headingRef.current?.focus(), 0)
    }
    window.addEventListener(OPEN_CONSENT_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, onOpen)
  }, [googleCmp])

  const save = (c: ConsentChoice) => {
    const before = current.current
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify({ ...c, v: CONSENT_VERSION, at: Date.now() }))
    } catch {}
    apply(c, true)
    setOpen(false)
    setDetails(false)
    // Scripts already running can't be unloaded, so a withdrawal clears their cookies and starts again.
    if (before && ((before.analytics && !c.analytics) || (before.ads && !c.ads))) {
      ;(window as AnyWindow)[`ga-disable-${gaId}`] = true
      clearGoogleCookies()
      window.location.reload()
    }
  }

  // Advertiser addresses contain a private key, so they must never reach Google Analytics
  const isPrivate = pathname?.startsWith('/admin') || pathname?.startsWith('/advertiser/')

  return (
    <>
      {consent?.analytics && !isPrivate && <GoogleAnalytics gaId={gaId} />}

      {open && !googleCmp && !isPrivate && (
        <section
          role="region"
          aria-labelledby="consent-title"
          className="fixed inset-x-0 bottom-0 z-[60] border-t border-white/10 bg-ink-900/[0.98] shadow-2xl pb-[env(safe-area-inset-bottom)]"
        >
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-5 max-h-[70dvh] overflow-y-auto">
            <h2 id="consent-title" ref={headingRef} tabIndex={-1} className="text-stone font-semibold text-base outline-none">
              Your cookie choices
            </h2>
            <p className="text-stone-muted text-sm leading-relaxed mt-1 max-w-3xl">
              {regionLocked ? (
                <>
                  We&apos;d like to use Google Analytics, which sets cookies, to see which pages are useful. It
                  doesn&apos;t run unless you agree, and the site works the same either way. We don&apos;t show
                  adverts where you are.{' '}
                </>
              ) : (
                <>
                  We&apos;d like to use Google Analytics to see which pages are useful, and Google AdSense to show
                  adverts that help fund the site. Both use cookies, and Google may share data with its advertising
                  partners. Neither runs unless you agree, and the site works the same either way.{' '}
                </>
              )}
              <Link href="/cookies" className="text-stone underline underline-offset-2">Cookie Policy</Link>
            </p>

            {details && (
              <fieldset className="mt-3 space-y-2">
                <legend className="sr-only">Choose what to allow</legend>
                <p className="text-sm text-stone-muted">
                  <strong className="text-stone">Essential</strong>: sign-in, your basket and this choice. Always on.
                </p>
                {([
                  ['analytics', 'Analytics', 'Google Analytics: counts visits and which pages are read.'],
                  ['ads', 'Advertising', 'Google AdSense: adverts, and measuring whether they are seen.'],
                ] as const).filter(([key]) => !(regionLocked && key === 'ads')).map(([key, label, help]) => (
                  <label key={key} className="flex items-start gap-3 py-1.5 text-sm text-stone-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft[key]}
                      onChange={e => setDraft(d => ({ ...d, [key]: e.target.checked }))}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-crimson"
                    />
                    <span><strong className="text-stone">{label}</strong>: {help}</span>
                  </label>
                ))}
              </fieldset>
            )}

            {/* Accept and reject carry equal weight, as the ICO expects. */}
            <div className="mt-4 grid grid-cols-2 sm:flex gap-2">
              <button type="button" onClick={() => save({ analytics: false, ads: false })} className="min-h-[44px] px-5 rounded-lg bg-stone text-ink-950 text-sm font-semibold hover:bg-white">
                Reject all
              </button>
              <button type="button" onClick={() => save({ analytics: true, ads: !regionLocked })} className="min-h-[44px] px-5 rounded-lg bg-stone text-ink-950 text-sm font-semibold hover:bg-white">
                Accept all
              </button>
              {details ? (
                <button type="button" onClick={() => save(regionLocked ? { ...draft, ads: false } : draft)} className="col-span-2 min-h-[44px] px-5 rounded-lg border border-white/20 text-stone text-sm font-medium hover:border-white/40">
                  Save my choices
                </button>
              ) : (
                <button type="button" onClick={() => { setDraft({ analytics: false, ads: false }); setDetails(true) }} className="col-span-2 min-h-[44px] px-5 rounded-lg border border-white/20 text-stone text-sm font-medium hover:border-white/40">
                  Choose
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
