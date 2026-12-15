// Checks a podcast listing must pass before it is published. Used by the admin form,
// the importers and `npm run quality:podcasts`. See ADSENSE_COMPLIANCE.md.
import { overlap, COPIED_AT } from './compute'

export interface ListingDraft {
  title?: string | null
  description?: string | null
  short_description?: string | null
  newsletter_worthy_summary?: string | null
  quick_verdict?: string | null
}

export interface QualityIssue { field: string; problem: string }

const strip = (s: string | null | undefined) => (s ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
const words = (s: string) => (s.match(/[A-Za-z0-9’']+/g) ?? []).length

const PRESS = /\b(FOR IMMEDIATE RELEASE|press release|premieres? (on )?(january|february|march|april|may|june|july|august|september|october|november|december)|available (now )?(on|wherever)|NEW YORK \(|LOS ANGELES \(|LONDON \()/i
const FIRST_HAND = /\b(we|I)(’|')?(ve| have)? (listened|binged|heard every)\b/i
const FILLER = /\b(delve|captivating|gripping journey|unparalleled|in the realm of|takes listeners on a journey|a must-listen for)\b/i

/**
 * Problems that should stop a listing going live. `sourceText` is the makers' own blurb
 * (feed or press copy) when known, so copying can be detected.
 */
export function listingIssues(d: ListingDraft, sourceText = ''): QualityIssue[] {
  const out: QualityIssue[] = []
  const desc = strip(d.description)
  const short = strip(d.short_description)
  if (words(desc) < 40) out.push({ field: 'description', problem: 'Under 40 words. Say what the show covers, who makes it and how it is told.' })
  if (PRESS.test(desc) || PRESS.test(short)) out.push({ field: 'description', problem: 'Reads like a press release. Rewrite it in our own words.' })
  for (const [field, text] of [['description', desc], ['short_description', short], ['newsletter_worthy_summary', strip(d.newsletter_worthy_summary)]] as const) {
    if (sourceText && overlap(text, sourceText) >= COPIED_AT) out.push({ field, problem: "Copies the makers' own description. Quote it with attribution, or rewrite it." })
    if (FIRST_HAND.test(text)) out.push({ field, problem: 'Claims we listened. Only say so if it is true, and record it as a listened assessment.' })
    if (FILLER.test(text)) out.push({ field, problem: 'Uses stock filler phrases.' })
  }
  if (short && desc && (desc.startsWith(short.slice(0, 80)) || short === desc)) out.push({ field: 'short_description', problem: 'Repeats the description.' })
  return out
}
