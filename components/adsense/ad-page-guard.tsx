'use client'
import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

// Next.js changes page without reloading, so AdSense started on an eligible page
// would still be running (and Auto ads could place adverts) on the next page, whatever
// that page's status. Once ad code is present, every move to another page is
// therefore a full page load: the new page starts clean and loads ad code only if the
// server put it there.

const adCodePresent = () => !!document.querySelector('script[src*="adsbygoogle.js"]')

export function AdPageGuard() {
  const pathname = usePathname()
  const first = useRef(pathname)

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return
      const url = new URL(a.href, window.location.href)
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return
      if (!adCodePresent()) return
      // next/link leaves a prevented click alone; other click handlers still run.
      e.preventDefault()
      window.location.assign(url.href)
    }
    window.addEventListener('click', onClick, true)
    return () => window.removeEventListener('click', onClick, true)
  }, [])

  // Anything that still navigates in place (router.push) gets a reload.
  useEffect(() => {
    if (first.current === pathname) return
    first.current = pathname
    if ((window as any).__ltcAdPage && (window as any).__ltcAdPage !== pathname) window.location.reload()
  }, [pathname])

  useEffect(() => {
    if (adCodePresent()) (window as any).__ltcAdPage ??= pathname
  }, [pathname])

  return null
}
