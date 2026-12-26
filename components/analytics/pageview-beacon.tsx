'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

// Counts page views without cookies (see app/api/analytics/pageview). Sends
// the path only: no query string, referrer, screen size or identifier. Runs
// once per client-side navigation. Admin, API and private advertiser paths are never sent.

const SKIP = /^\/(admin|api|advertiser)(\/|$)/

export function PageviewBeacon() {
  const pathname = usePathname()

  useEffect(() => {
    if (!pathname || SKIP.test(pathname)) return
    try {
      const body = new Blob([JSON.stringify({ path: pathname })], { type: 'application/json' })
      if (!navigator.sendBeacon?.('/api/analytics/pageview', body)) {
        void fetch('/api/analytics/pageview', { method: 'POST', body, keepalive: true }).catch(() => {})
      }
    } catch {
      // Counting must never break the page
    }
  }, [pathname])

  return null
}
