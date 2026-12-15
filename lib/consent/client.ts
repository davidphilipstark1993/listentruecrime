'use client'
import { sendGAEvent } from '@next/third-parties/google'

// The only door to analytics for the rest of the site. Components call trackEvent();
// it does nothing until the visitor's consent (see components/consent) allows it.

export const OPEN_CONSENT_EVENT = 'ltc:open-consent'
export const CONSENT_CHANGED_EVENT = 'ltc:consent-changed'

declare global {
  interface Window {
    __ltcConsent?: { analytics: boolean; ads: boolean; settled: boolean }
  }
}

export function analyticsAllowed(): boolean {
  return typeof window !== 'undefined' && window.__ltcConsent?.analytics === true
}

/** False while the consent banner is still waiting for an answer. */
export function consentSettled(): boolean {
  return typeof window !== 'undefined' && window.__ltcConsent?.settled === true
}

export function trackEvent(event: string, params: Record<string, string | number> = {}) {
  if (!analyticsAllowed()) return
  try {
    sendGAEvent('event', event, params)
  } catch {
    // Analytics must never break the page
  }
}

export function openConsentSettings() {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))
}
