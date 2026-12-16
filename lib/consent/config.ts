// Consent rules shared by the server route and the browser.

/** EEA (EU27 + Iceland, Liechtenstein, Norway), UK and Switzerland: Google's EU user consent policy area. */
export const CONSENT_COUNTRIES = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT',
  'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH',
  // Crown dependencies and Gibraltar follow equivalent rules.
  'GG', 'JE', 'IM', 'GI',
])

/** Unknown location counts as needing consent. */
export function consentRequired(country: string | null | undefined): boolean {
  const c = (country ?? '').trim().toUpperCase()
  return !/^[A-Z]{2}$/.test(c) || c === 'XX' || CONSENT_COUNTRIES.has(c)
}

export const CONSENT_KEY = 'ltc_consent'
/** Raise this when the purposes change, so everyone is asked again. */
export const CONSENT_VERSION = 1
/** Ask again after six months. */
export const CONSENT_MAX_AGE_MS = 183 * 24 * 60 * 60 * 1000

export interface ConsentChoice {
  analytics: boolean
  ads: boolean
}

export interface StoredConsent extends ConsentChoice {
  v: number
  at: number
}

export function parseStoredConsent(raw: string | null, now = Date.now()): StoredConsent | null {
  if (!raw) return null
  try {
    const c = JSON.parse(raw) as Partial<StoredConsent>
    if (c.v !== CONSENT_VERSION || typeof c.at !== 'number') return null
    if (typeof c.analytics !== 'boolean' || typeof c.ads !== 'boolean') return null
    if (now - c.at > CONSENT_MAX_AGE_MS || c.at > now + 86_400_000) return null
    return c as StoredConsent
  } catch {
    return null
  }
}

/**
 * What may run. A recorded choice always wins. Without one, places that need consent
 * get nothing, and elsewhere a Global Privacy Control / Do Not Track signal counts as a no.
 */
export function resolveConsent(stored: ConsentChoice | null, required: boolean, optOutSignal: boolean): ConsentChoice {
  if (stored) return { analytics: stored.analytics, ads: stored.ads }
  const ok = !required && !optOutSignal
  // Outside the consent area ads may still show, but non-personalised, for opt-out signals.
  return { analytics: ok, ads: !required }
}

/** What Google's certified CMP reports through the IAB TCF API (__tcfapi). */
export interface TcData {
  gdprApplies?: boolean
  eventStatus?: string
  purpose?: { consents?: Record<string, boolean> }
  vendor?: { consents?: Record<string, boolean> }
}

/** Google's vendor ID in the IAB Global Vendor List. */
export const GOOGLE_VENDOR_ID = 755

/**
 * Consent from Google's certified CMP, read from its TCF data. Null until the visitor has
 * answered (or a stored answer has loaded): until then everything stays denied.
 *  - Ads: storage on the device (purpose 1) and Google as a vendor.
 *  - Personalised ads: also purposes 3 and 4 (build and use a profile).
 *  - Analytics: purposes 1, 8 and 9 (measure content, understand audiences).
 * Where the GDPR does not apply, the CMP asks nothing; opt-out signals still count.
 */
export function consentFromTcf(tc: TcData, optOutSignal: boolean): (ConsentChoice & { personal: boolean }) | null {
  if (tc.gdprApplies === false) return { analytics: !optOutSignal, ads: true, personal: !optOutSignal }
  if (tc.eventStatus !== 'tcloaded' && tc.eventStatus !== 'useractioncomplete') return null
  const p = tc.purpose?.consents ?? {}
  const google = tc.vendor?.consents?.[GOOGLE_VENDOR_ID] === true
  const ads = p[1] === true && google
  return {
    ads,
    personal: ads && p[3] === true && p[4] === true && !optOutSignal,
    analytics: p[1] === true && p[8] === true && p[9] === true && !optOutSignal,
  }
}
