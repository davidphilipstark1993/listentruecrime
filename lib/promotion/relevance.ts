import { CATEGORY_CURATED_SLUGS, CATEGORY_TO_CASE_TYPES } from '@/lib/types/database'

/** The facts about a promoted podcast used to decide which pages it belongs on. Never its scores. */
export interface PromotedPodcast {
  slug: string
  country: string | null
  case_types: string[] | null
}

/**
 * Whether a promoted podcast is relevant to a category page, by the same rules
 * that page uses for its own list. Score-based categories (binge-worthy) never
 * carry promotions: being there has to be earned.
 */
export function relevantToCategory(podcast: PromotedPodcast, category: string): boolean {
  if (category === 'binge-worthy') return false
  if (category === 'uk-crime') return podcast.country === 'UK'
  if (category === 'australian-crime') return podcast.country === 'AU'
  if (CATEGORY_CURATED_SLUGS[category]) return CATEGORY_CURATED_SLUGS[category].includes(podcast.slug)
  const types: readonly string[] = CATEGORY_TO_CASE_TYPES[category] ?? []
  return (podcast.case_types ?? []).some(t => types.includes(t))
}
