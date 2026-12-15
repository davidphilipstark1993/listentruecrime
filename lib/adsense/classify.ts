import type { AdStatus } from './types'

// Automatic first assessment of a page's suitability for Google ads.
//
// It is deliberately one-sided: it can only be too cautious. Google's Publisher
// Policies prohibit ads beside content that sexualises children, glorifies violence
// and so on; its Publisher Restrictions limit ads beside shocking or sexual content.
// This site's journalism is neither, but pages built around those subjects are kept
// away from ads rather than argued about. Being marked restricted or ineligible says
// nothing about whether a page is published, indexed or any good.

export type PageType = 'podcast' | 'blog' | 'case' | 'hub' | 'info'

export interface AssessInput {
  pageType: PageType
  title: string
  /** Every word the page itself contributes (not navigation, cards or generated lists). */
  text: string
  /** Words written by or for this site, as opposed to quoted from a show's feed. Defaults to all. */
  originalWords?: number
  /** Number of affiliate/product placements written into the page body. */
  commercialLinks?: number
  /** True when the page's purpose is to sell (gift guides, buying guides). */
  commercialPage?: boolean
}

export interface Assessment {
  status: Exclude<AdStatus, 'pending'>
  reasons: string[]
  words: number
}

export const MIN_ORIGINAL_WORDS: Record<PageType, number> = {
  podcast: 250,
  blog: 600,
  case: 300,
  hub: 150,
  info: 200,
}

/** One commercial placement per this many words, at most. */
export const WORDS_PER_COMMERCIAL_LINK = 150

interface Topic {
  reason: string
  re: RegExp
  /** Matches per 1,000 words that make the subject central rather than mentioned. */
  perThousand: number
  /** Never central on fewer than this many matches. */
  min: number
}

export const TOPICS: Topic[] = [
  {
    reason: 'Child sexual abuse or exploitation',
    re: /\b(child (?:sex(?:ual)?|porn\w*|abuse|molest\w*|exploitation|traffick\w*)|csam|p(?:a)?edophil\w*|molest(?:ed|ing|er|ation)|child marriages?|child brides?|sexual(?:ly)? abus\w+|abused? (?:boys|girls|children|minors)|(?:underage|minors?) (?:girls?|boys?|sex\w*)|grooming)\b/gi,
    perThousand: 1.2,
    min: 1,
  },
  {
    reason: 'Sexual violence or sexual offences',
    re: /\b(rap(?:e[ds]?|ist|ists|ing)|sexual(?:ly)? (?:assault\w*|violen\w+|torture\w*|offen[cd]\w+|predator\w*|misconduct)|sex (?:offender\w*|traffick\w*|slave\w*|crimes?)|revenge porn|sextortion|necrophil\w*)\b/gi,
    perThousand: 1.5,
    min: 2,
  },
  {
    reason: 'Graphic violence or gore',
    re: /\b(dismember\w*|decapitat\w*|behead\w*|mutilat\w*|disembowel\w*|cannibal\w*|tortur(?:e[ds]?|ing)|butchered|severed|gore|gory|bloodbath|(?:burned|buried) alive|acid bath)\b/gi,
    perThousand: 1.5,
    min: 2,
  },
  {
    reason: 'Terrorism or mass killing',
    re: /\b(terroris[mt]s?|terror attacks?|suicide bomb\w*|mass shoot\w*|school shoot\w*|massacres?|jihad\w*|isis|al[- ]qaeda|genocide|bombings?|mass murder\w*)\b/gi,
    perThousand: 2,
    min: 2,
  },
  {
    reason: 'Killing of a child',
    re: /\b(?:murder|killing|killed|death|murdered|abduction)(?: \w+){0,3} (?:baby|babies|infants?|toddlers?|child(?:ren)?|(?:her|his|their) (?:son|daughter|sons|daughters|kids))\b|\b(?:infanticide|filicide|(?:child|baby|toddler|family annihilat\w*) (?:murder\w*|killer\w*|killing\w*))\b/gi,
    perThousand: 1.8,
    min: 2,
  },
  {
    reason: 'Suicide or self-harm',
    re: /\b(suicid(?:e|es|al)|self[- ]harm\w*|took (?:his|her|their) own li(?:fe|ves))\b/gi,
    perThousand: 2.5,
    min: 2,
  },
]

// Responsible writing avoids the words above, so cases whose facts put them on
// Google's sensitive list are also named. Matched against the title only.
export const NAMED_CASES: { reason: string; re: RegExp }[] = [
  {
    reason: 'Case with child victims',
    re: /\b(soham|mccann|operation grange|letby|jonben[eé]t|etan patz|rhys jones|little boy blue|shannon matthews|moorside|chris watts|watts family|vallow|daybell|wineville|changeling|delphi|reena virk|natalia grace|asha degree|bowraville|milly dowler|levi bellfield|white house farm|jeremy bamber|bulger|moors murders|ivy ridge|maternal instinct|taylor parker|heavenly creatures|unknown number|digital trail|michael jackson)\b/i,
  },
  {
    reason: 'Sexually motivated or especially graphic murders',
    re: /\b(dahmer|gacy|ed gein|ed kemper|mindhunter|nilsen|des\b|fred west|appropriate adult|yorkshire ripper|long shadow|peter sutcliffe|the ripper|ted bundy|golden state killer|gilgo|long island serial|larry hall|black bird|killing fields|btk|peter manuel|in plain sight|don'?t f\*{0,2}\S* with cats|magnotta|henry lee lucas|confession killer|cannibal|serial killer)\b/i,
  },
]

/** Reading and gift lists exist to recommend products, whatever their frontmatter says. */
const COMMERCIAL_TITLE = /\b(books?|audiobooks?|audible|gifts?|merch)\b/i

/** A single hit in the title is enough: the page is about that subject. */
export const TITLE_TOPICS = TOPICS.slice(0, 5)

const PRESS_RELEASE =
  /\(\w+\.? \d{1,2}, 20\d\d\)\s*[—–-]|\bfor immediate release\b|\b(?:available|streaming|out) now (?:on|wherever)\b|\bwherever you (?:get|listen)\b|\bofficial trailer is available\b|\bpremieres \w+ \d{1,2}\b/i

export const countWords = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0)
const hits = (re: RegExp, text: string) => (text.match(re) ?? []).length

export function assessPage(input: AssessInput): Assessment {
  const words = countWords(input.text)
  const original = input.originalWords ?? words
  const restricted: string[] = []
  const ineligible: string[] = []

  for (const t of TOPICS) {
    const n = hits(t.re, input.text)
    const central = n >= t.min && (n / Math.max(words, 250)) * 1000 >= t.perThousand
    const inTitle = TITLE_TOPICS.includes(t) && hits(t.re, input.title) > 0
    if (central || inTitle) restricted.push(t.reason)
  }

  if (input.pageType !== 'hub') for (const c of NAMED_CASES) if (c.re.test(input.title)) restricted.push(c.reason)

  const min = MIN_ORIGINAL_WORDS[input.pageType]
  if (original < min) ineligible.push(`Thin: ${original} original words, needs ${min}`)
  if (PRESS_RELEASE.test(input.text)) ineligible.push('Contains press-release or promotional wording')
  if (input.commercialPage || (input.pageType === 'blog' && COMMERCIAL_TITLE.test(input.title))) ineligible.push('Commercial page: exists to recommend products')
  else if ((input.commercialLinks ?? 0) > words / WORDS_PER_COMMERCIAL_LINK) {
    ineligible.push('Too many product links for the amount of editorial content')
  }

  // The subject restriction is listed first, but failing on quality is the stronger result.
  const reasons = [...restricted, ...ineligible]
  return {
    status: ineligible.length ? 'ineligible' : restricted.length ? 'restricted' : 'eligible',
    reasons,
    words,
  }
}
