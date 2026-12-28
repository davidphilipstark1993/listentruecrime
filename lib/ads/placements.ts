// Every place an advert can appear. To add a new placement:
//   1. add an entry here,
//   2. drop <AdSlot placement="your_key" /> where it should render.
// No migration is needed — ads.placements is validated against this list
// in code (lib/ads/schema.ts), and the admin form builds its checkboxes
// from it.

export type AdLayout = 'feature' | 'card' | 'banner' | 'promoted'

export interface AdPlacement {
  key: string
  label: string
  /** Plain-English location, shown in the admin form. */
  where: string
  /** Default layout. The homepage promo switches to 'card' when two ads share the row. */
  layout: AdLayout
  /** Most adverts shown at once in this placement. Keep this low: they should read as recommendations. */
  maxAds: number
  /**
   * How many campaigns may share a promoted slot over the same dates. Visitors see
   * `maxAds` of them at a time, picked at random (see AdSlotClient), so every
   * campaign gets an equal share. Left out: one campaign only.
   */
  capacity?: number
  /** Sold with the Site-Wide Sponsor package only. */
  sponsor?: boolean
  /**
   * A slot sold through /promote-your-podcast. Promoted slots only ever show
   * adverts linked to a campaign, and every other slot only ever shows house
   * adverts, so a paid advert can't appear under the house label or vice versa.
   */
  promoted?: boolean
  /** 'own_podcast': only shown on the profile of the podcast being promoted. */
  scope?: 'own_podcast'
  /** Where it is delivered. Newsletter slots are never rendered on a web page. */
  channel?: 'newsletter'
}

/** Campaigns a shared slot can hold. More would leave each one too small a share to be worth £49. */
export const SHARED_SLOT_CAPACITY = 18

export const AD_PLACEMENTS: readonly AdPlacement[] = [
  {
    key: 'homepage_promo',
    label: 'Homepage: promotional section',
    where: 'A featured panel on the homepage, directly under the newsletter signup. Up to 2 adverts side by side.',
    layout: 'feature',
    maxAds: 2,
  },
  {
    key: 'homepage_between',
    label: 'Homepage: between sections',
    where: 'A slim banner on the homepage between the category links and the community-rated podcasts. 1 advert.',
    layout: 'banner',
    maxAds: 1,
  },
  {
    key: 'podcast_review',
    label: 'Podcast review pages',
    where: 'The sidebar of every podcast review page (below the page content on mobile). 1 advert.',
    layout: 'card',
    maxAds: 1,
  },
  {
    key: 'article',
    label: 'Articles and blog posts',
    where: 'At the end of every article, after the text and before the share buttons. 1 advert.',
    layout: 'card',
    maxAds: 1,
  },
  {
    key: 'newsletter_confirmed',
    label: 'Newsletter confirmation page',
    where: 'Under the buttons on the "You\'re subscribed" page, shown only after a successful confirmation. 1 advert.',
    layout: 'card',
    maxAds: 1,
  },
  {
    key: 'promoted_home',
    label: 'Promoted: homepage',
    where: 'The labelled "Featured this month" slot near the top of the homepage, separate from every editorial list.',
    layout: 'promoted',
    maxAds: 1,
    promoted: true,
    capacity: SHARED_SLOT_CAPACITY,
  },
  {
    key: 'promoted_best',
    label: 'Promoted: best podcasts page',
    where: 'The labelled "Featured this month" slot near the top of /best-true-crime-podcasts and every /best/... list. It is not part of any ranked list.',
    layout: 'promoted',
    maxAds: 1,
    promoted: true,
    capacity: SHARED_SLOT_CAPACITY,
  },
  {
    key: 'promoted_browse',
    label: 'Promoted: podcast directory',
    where: 'A labelled strip above the results on /browse. It does not change the results or their order.',
    layout: 'promoted',
    maxAds: 1,
    promoted: true,
    capacity: SHARED_SLOT_CAPACITY,
  },
  {
    key: 'promoted_category',
    label: 'Promoted: relevant category pages',
    where: 'A labelled strip below the list on category pages that match the podcast. Never on score-based categories.',
    layout: 'promoted',
    maxAds: 1,
    promoted: true,
    capacity: SHARED_SLOT_CAPACITY,
  },
  {
    key: 'promoted_guide',
    label: 'Promoted: listening guides',
    where: 'A labelled strip in podcast guides (/blog and /podcasts-like). Never on case articles or anything about a real victim.',
    layout: 'promoted',
    maxAds: 1,
    promoted: true,
    capacity: SHARED_SLOT_CAPACITY,
  },
  {
    key: 'promoted_profile',
    label: 'Promoted: the podcast’s own profile',
    where: 'A labelled badge and link on the promoted podcast’s own profile page only.',
    layout: 'promoted',
    maxAds: 1,
    promoted: true,
    scope: 'own_podcast',
  },
  {
    key: 'newsletter_sponsor',
    label: 'Newsletter: sponsored slot',
    where: 'One labelled block per issue. Choose the issue in This Week’s Newsletter, then approve it as usual. Never sent automatically.',
    layout: 'promoted',
    maxAds: 1,
    promoted: true,
    channel: 'newsletter',
  },
  {
    key: 'sponsor_home',
    label: 'Site sponsor: homepage',
    where: 'A labelled sponsor banner on the homepage. One sponsor at a time.',
    layout: 'banner',
    maxAds: 1,
    promoted: true,
    sponsor: true,
  },
  {
    key: 'sponsor_best',
    label: 'Site sponsor: best podcasts page',
    where: 'A labelled sponsor banner on /best-true-crime-podcasts, below the ranked list.',
    layout: 'banner',
    maxAds: 1,
    promoted: true,
    sponsor: true,
  },
  {
    key: 'sponsor_podcast',
    label: 'Site sponsor: podcast pages',
    where: 'A labelled sponsor card in the sidebar of podcast pages.',
    layout: 'card',
    maxAds: 1,
    promoted: true,
    sponsor: true,
  },
  {
    key: 'sponsor_newsletter',
    label: 'Site sponsor: every newsletter',
    where: 'A labelled callout in every Sunday issue during the sponsorship, separate from the single promotion slot.',
    layout: 'promoted',
    maxAds: 1,
    promoted: true,
    sponsor: true,
    channel: 'newsletter',
  },
] as const

export const AD_PLACEMENT_KEYS = AD_PLACEMENTS.map(p => p.key) as [string, ...string[]]

/** Promoted slots take campaign adverts only; house slots take house adverts only. */
export function placementsMatch(placements: string[], isCampaignAd: boolean): boolean {
  return placements.every(k => Boolean(getPlacement(k)?.promoted) === isCampaignAd)
}

/** Blog categories that recommend shows. "Deep Dives" and "True Crime Cases" cover real cases, so they carry no paid promotion. */
export const PROMOTED_GUIDE_CATEGORIES = ['Podcast Recommendations', 'Listening Guides', 'Comparisons', 'Beginner Guides', 'New Releases']

/** The slots each package includes. */
export const PACKAGE_PLACEMENTS: Record<'featured' | 'newsletter' | 'package' | 'site_sponsor', string[]> = {
  featured: ['promoted_home', 'promoted_best', 'promoted_browse', 'promoted_category', 'promoted_guide', 'promoted_profile'],
  newsletter: ['newsletter_sponsor'],
  package: ['promoted_home', 'promoted_best', 'promoted_browse', 'promoted_category', 'promoted_guide', 'promoted_profile', 'newsletter_sponsor'],
  site_sponsor: ['sponsor_home', 'sponsor_best', 'sponsor_podcast', 'sponsor_newsletter'],
}

export function getPlacement(key: string): AdPlacement | undefined {
  return AD_PLACEMENTS.find(p => p.key === key)
}

/** Recommended artwork: 16:9 landscape, e.g. 1600 x 900 px. */
export const RECOMMENDED_ASPECT = 16 / 9
export const RECOMMENDED_SIZE_LABEL = '1600 × 900 px (16:9 landscape)'
