'use client'
import { useEffect, useRef, useState } from 'react'
import { ADSENSE_CLIENT } from '@/lib/adsense/config'
import { CONSENT_CHANGED_EVENT } from '@/lib/consent/client'
import { cn } from '@/lib/utils'

/**
 * One responsive in-content AdSense unit. It never loads ad code itself: render it only
 * on pages where <AdCode> has (see lib/adsense/units.ts).
 *
 * Nothing is drawn, and nothing is requested, until this visitor's ads are allowed. The
 * unit sits in the text flow under an "Advertisement" label, and disappears if Google
 * has no advert for it.
 */
export function AdUnit({ slot, className }: { slot: string; className?: string }) {
  const [allowed, setAllowed] = useState(false)
  const requested = useRef(false)

  useEffect(() => {
    const check = () => setAllowed(window.__ltcConsent?.ads === true)
    check()
    window.addEventListener(CONSENT_CHANGED_EVENT, check)
    return () => window.removeEventListener(CONSENT_CHANGED_EVENT, check)
  }, [])

  useEffect(() => {
    if (!allowed) {
      requested.current = false // consent withdrawn: a later yes draws a new, empty unit
      return
    }
    if (requested.current) return
    requested.current = true
    try {
      const w = window as Window & { adsbygoogle?: unknown[] }
      ;(w.adsbygoogle = w.adsbygoogle || []).push({})
    } catch {
      // An advert must never break the page
    }
  }, [allowed])

  if (!allowed) return null
  return (
    <aside aria-label="Advertisement" className={cn('not-prose my-10 has-[ins[data-ad-status=unfilled]]:hidden', className)}>
      <p className="text-2xs uppercase tracking-widest text-stone-subtle text-center mb-2">Advertisement</p>
      <ins
        className="adsbygoogle block min-h-[250px]"
        style={{ display: 'block' }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  )
}
