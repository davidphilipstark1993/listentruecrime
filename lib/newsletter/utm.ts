// Campaign tags (utm_*) for newsletter signups. Shared by the forms and the API.

export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'] as const
export type Utm = Partial<Record<(typeof UTM_KEYS)[number], string>>

const MAX_LENGTH = 100

/** Keeps only non-empty utm_* strings, trimmed and capped. Anything else is dropped, never an error. */
export function cleanUtm(input: unknown): Utm {
  const out: Utm = {}
  if (!input || typeof input !== 'object') return out
  for (const key of UTM_KEYS) {
    const raw = (input as Record<string, unknown>)[key]
    if (typeof raw !== 'string') continue
    const value = raw.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, MAX_LENGTH)
    if (value) out[key] = value
  }
  return out
}

export function utmFromSearch(search: string): Utm {
  return cleanUtm(Object.fromEntries(new URLSearchParams(search)))
}

// The tags are on the landing URL, but people often sign up a page or two later.
// They are remembered in memory only: no cookie or browser storage, so nothing
// here needs cookie consent, and they are forgotten on a full page load.
let remembered: Utm = {}

/** Call when a form mounts. A newer tagged URL replaces the remembered tags as a set. */
export function rememberUtm(search: string): void {
  const found = utmFromSearch(search)
  if (Object.keys(found).length) remembered = found
}

/** Tags to send with a signup: the current URL's, else the ones this visit arrived with. */
export function currentUtm(search: string): Utm {
  rememberUtm(search)
  return remembered
}
