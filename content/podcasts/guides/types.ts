// Research-based guides for podcast profiles (Phase 2, December 2026).
//
// Rules (see ADSENSE_COMPLIANCE.md and /editorial-policy):
//  - Written from the show's own feed (episode titles, dates, lengths, credits), its
//    directory listings and any source named in `sources`. Nobody claims to have listened.
//  - No invented episodes: every title in `start` appears in the show's feed
//    (scripts/podcast-verify/check-guides.ts checks this against the cached feeds).
//  - `compare` names only shows with a published profile here.
//  - No spoilers. Endings of cases are mentioned only when they are public record and
//    necessary to choose a show, never the reveal a series is built around.
//  - Never paste or paraphrase the makers' own blurb.

export type ListeningOrder = 'any' | 'in-order' | 'series-in-order'

export interface PodcastGuide {
  /** ISO date the guide was researched. */
  checkedOn: string
  /** What the show is and covers, in our words. */
  about: string[]
  /** How it is told: structure, tone, episode shape. */
  format: string
  /** Who it suits, and who might want something else. */
  suits: string
  /** Where to start, naming real episodes from the feed. */
  start: string
  order: ListeningOrder
  /** Content notes, based on episode titles and descriptions. */
  warnings?: string[]
  compare?: { slug: string; title: string; note: string }[]
  /** Sources beyond the show's feed and Apple Podcasts listing, which are added automatically. */
  sources?: { label: string; url: string }[]
}

export const ORDER_LABEL: Record<ListeningOrder, string> = {
  any: 'Episodes stand alone: start anywhere.',
  'in-order': 'Listen in order: it is one continuous story.',
  'series-in-order': 'Each series stands alone, but listen to a series in order.',
}
