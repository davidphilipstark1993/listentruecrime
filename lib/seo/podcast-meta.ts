// Title/description/canonical/robots for a podcast page. Editor-entered SEO
// fields win; otherwise text is generated from the podcast's own facts
// (name, host, producer, format) plus Binge Factor and listener ratings
// when those scores exist.
import type { Podcast, RatingStats } from '@/lib/types/database'
import { ratingStatsOf } from '@/lib/rating-stats'

type MetaSource = Pick<
  Podcast,
  'title' | 'short_description' | 'description' | 'host_name' | 'producer' | 'format_type' |
  'seo_title' | 'meta_description' | 'og_title' | 'og_description' | 'canonical_url' | 'noindex' |
  'binge_factor'
> & {
  rating_stats?: RatingStats | RatingStats[] | null
}

const FORMAT_WORDS: Record<string, string> = { Serialized: 'serialised', Episodic: 'episodic' }

const clean = (v: string | null | undefined) => v?.trim() || null

const MAX_DESCRIPTION = 160
const MAX_TITLE = 60
const BRAND_SUFFIX = ' | ListenTrueCrime'

// short_description is sometimes an audience note ("Listeners who prefer...") rather than
// a sentence about the show; as a meta description it reads as a fragment.
const AUDIENCE_BLURB = /^(listeners|fans|anyone|people|those|readers|viewers|audiences|perfect for|ideal for|best for|great for|suited|for )/i

/** Whole sentences up to `max` characters; otherwise a word-boundary cut with an ellipsis. */
export function fitSentences(text: string, max = MAX_DESCRIPTION): string {
  const t = text.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const sentences = t.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? []
  let out = ''
  for (const sentence of sentences) {
    const next = `${out} ${sentence.trim()}`.trim()
    if (next.length > max) break
    out = next
  }
  if (out) return out
  return `${t.slice(0, max - 1).replace(/\s+\S*$/, '')}…`
}

export function generatedDescription(p: MetaSource): string {
  const format = FORMAT_WORDS[p.format_type ?? '']
  const host = clean(p.host_name)
  const producer = clean(p.producer)
  const credit = [host && `hosted by ${host}`, producer && `produced by ${producer}`].filter(Boolean).join(' and ')
  return `${p.title} is ${format ? `a ${format}` : 'a'} true crime podcast${credit ? `, ${credit}` : ''}.`
}

function scoreBits(p: MetaSource): string[] {
  const bits: string[] = []
  if (typeof p.binge_factor === 'number') bits.push(`Binge Factor ${p.binge_factor}/10`)
  const stats = ratingStatsOf(p.rating_stats)
  if (stats && stats.rating_count > 0 && typeof stats.avg_overall === 'number') {
    bits.push(`listener rating ${stats.avg_overall.toFixed(1)}/5`)
  }
  return bits
}

function generatedTitle(p: MetaSource): string {
  const binge = typeof p.binge_factor === 'number' ? p.binge_factor : null
  const withScore = binge != null ? `${p.title} Review: Binge Factor ${binge}/10` : `${p.title} Review`
  if (`${withScore}${BRAND_SUFFIX}`.length <= MAX_TITLE) return withScore
  return `${p.title} Review`
}

function withScores(description: string, p: MetaSource): string {
  const bits = scoreBits(p)
  if (!bits.length) return fitSentences(description)
  const lead = `${bits.join('. ')}.`
  if (description.toLowerCase().includes('binge factor') || description.toLowerCase().includes('binge rating')) {
    return fitSentences(description)
  }
  const combined = `${lead} ${description}`
  return fitSentences(combined)
}

export function buildPodcastMeta(p: MetaSource, slug: string, base: string) {
  // Editor-entered descriptions first, then generated. (short_description and
  // description are themselves editor fields, as before.)
  const short = clean(p.short_description)
  const full = clean(p.description)
  const generated =
    (short && !(AUDIENCE_BLURB.test(short) && full) ? short : null) ??
    (full ? `${p.title} review: ${full}` : null) ??
    generatedDescription(p)
  const description = clean(p.meta_description) ?? withScores(generated, p)
  const title = clean(p.seo_title) ? { absolute: clean(p.seo_title)! } : generatedTitle(p)

  return {
    title,
    description,
    ogTitle: clean(p.og_title) ?? clean(p.seo_title) ?? `${p.title} | ListenTrueCrime`,
    ogDescription: clean(p.og_description) ?? description,
    canonical: clean(p.canonical_url) ?? `${base}/podcasts/${slug}`,
    robots: p.noindex ? { index: false, follow: true } : undefined,
  }
}
