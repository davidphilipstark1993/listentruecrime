// ============================================================
// Database Types — mirror of Supabase schema
// ============================================================

import type { PromotionInterest, PromotionEnquiryStatus } from '@/lib/promotion/packages'
import type { AffiliatePageType } from '@/lib/affiliates/providers'

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export interface Profile {
  id: string
  email: string | null
  username: string | null
  avatar_url: string | null
  is_admin: boolean
  created_at: string
}

export interface Podcast {
  id: string
  title: string
  slug: string
  description: string | null
  short_description: string | null
  image_url: string | null
  country: string | null
  case_types: string[] | null
  format_type: string | null
  host_style: string | null
  factual_style: string | null
  binge_factor: number | null
  episode_length: string | null
  episode_count: string | null
  best_episode_to_start: string | null
  platforms: string[] | null
  if_you_liked_this: string[] | null
  is_featured: boolean
  is_published: boolean
  newsletter_worthy_summary: string | null
  quick_verdict: string | null
  host_name: string | null
  host_bio: string | null
  website_url: string | null
  // Editor-entered; null/empty means "not entered" and pages must show nothing.
  producer: string | null
  rating: number | null
  rating_is_provisional: boolean
  platform_urls: Record<string, string> | null
  country_name: string | null
  seo_title: string | null
  meta_description: string | null
  og_title: string | null
  og_description: string | null
  canonical_url: string | null
  noindex: boolean
  created_at: string
  updated_at: string
}

export interface PodcastWithStats extends Podcast {
  rating_stats: RatingStats | null
  review_count: number
}

export interface Rating {
  id: string
  user_id: string | null // null for anonymous ratings mirrored from anonymous_ratings
  anonymous_rating_id: string | null
  podcast_id: string
  storytelling_score: number | null
  research_score: number | null
  host_quality_score: number | null
  production_score: number | null
  binge_factor_score: number | null
  factual_accuracy_score: number | null
  overall_score: number | null
  created_at: string
}

export interface RatingStats {
  podcast_id: string
  rating_count: number
  avg_storytelling: number | null
  avg_research: number | null
  avg_host_quality: number | null
  avg_production: number | null
  avg_binge_factor: number | null
  avg_factual_accuracy: number | null
  avg_overall: number | null
}

export interface Review {
  id: string
  user_id: string
  podcast_id: string
  content: string
  approved: boolean
  flagged: boolean
  created_at: string
  // Joined fields
  profile?: Pick<Profile, 'username' | 'avatar_url'>
}

export interface Favourite {
  id: string
  user_id: string
  podcast_id: string
  created_at: string
}

export type NewsletterSubscriberStatus = 'pending' | 'active' | 'unsubscribed' | 'bounced' | 'suppressed'

export interface NewsletterSubscriber {
  id: string
  email: string
  first_name: string | null
  source: string | null
  /** 'top10_requested' when a pending subscriber later used a form promising the Top 10 (see app/api/newsletter). */
  source_detail: string | null
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  status: NewsletterSubscriberStatus
  consent: boolean
  subscribed_at: string
  unsubscribed_at: string | null
  sendgrid_synced: boolean
  sendgrid_contact_id: string | null
  welcome_sent: boolean
  created_at: string
  updated_at: string
}

export interface PodcastPromotionEnquiry {
  id: string
  created_at: string
  updated_at: string
  name: string
  email: string
  podcast_name: string
  podcast_website: string | null
  rss_feed: string | null
  package_interest: PromotionInterest
  campaign_timing: string | null
  message: string | null
  newsletter_opt_in: boolean
  status: PromotionEnquiryStatus
  admin_notes: string | null
}

// ============================================================
// Affiliate products (see lib/affiliates/providers.ts)
// ============================================================

export interface AffiliateProduct {
  id: string
  created_at: string
  updated_at: string
  slug: string
  provider: string
  title: string
  creator: string | null
  description: string | null
  destination_url: string | null
  affiliate_url: string | null
  link_text: string | null
  image_url: string | null
  category: string | null
  active: boolean
  disclosure_required: boolean
  admin_notes: string | null
  /** Shown in the bookshop / featured lists (migration 039). */
  is_featured: boolean
  /** Last manual availability check (migration 039). */
  last_verified_at: string | null
  /** Human-confirmed availability (migration 039). */
  availability_status: 'unverified' | 'available' | 'unavailable' | 'discontinued'
}

/** Per-marketplace Associates URL for a product (migration 039). */
export interface AffiliateProductLink {
  id: string
  created_at: string
  updated_at: string
  product_id: string
  marketplace: 'uk' | 'us' | 'ca' | 'au' | 'ie'
  affiliate_url: string
  tracking_id: string
  is_default: boolean
}

/** One manual availability check (migration 040). Plain HTTP HEAD only. */
export interface AffiliateProductCheck {
  id: string
  checked_at: string
  product_id: string
  marketplace: 'uk' | 'us' | 'ca' | 'au' | 'ie'
  http_status: number | null
  available: boolean
  checked_by: 'admin' | 'api'
  note: string | null
}

/** Row of the affiliate_products_missing_tag view (migration 040). */
export interface AffiliateProductMissingTag {
  id: string
  slug: string
  title: string
  provider: string
  affiliate_url: string | null
}

export interface AffiliatePlacement {
  id: string
  created_at: string
  product_id: string
  page_type: AffiliatePageType
  page_key: string
  position: number
  note: string | null
}

export interface AffiliateProductClickStats {
  product_id: string
  total_clicks: number
  clicks_30d: number
  last_click_at: string | null
}

/**
 * One line of an imported Amazon Associates earnings report
 * (migration 042). Actuals as reported by Amazon — never estimated.
 */
export interface AffiliateEarning {
  id: string
  report_date: string
  marketplace: 'uk' | 'us' | 'ca' | 'au' | 'ie'
  tracking_id: string | null
  asin: string | null
  product_title: string | null
  clicks: number
  ordered_items: number
  shipped_items: number
  revenue: number
  earnings: number
  currency: string
  source_filename: string | null
  imported_at: string
  dedupe_key: string
}

// ============================================================
// Podcast discovery / newsletter automation types
// ============================================================

export type PodcastDiscoveryStatus =
  | 'discovered'
  | 'researching'
  | 'researched'
  | 'shortlisted'
  | 'approved'
  | 'rejected'
  | 'featured'

export interface PodcastDiscoveryHost {
  name: string
  verified: boolean
}

export interface PodcastDiscoverySource {
  url: string
  note: string
}

export interface PodcastDiscovery {
  id: string
  podcast_name: string
  normalized_name: string
  rss_url: string | null
  website_url: string | null
  apple_url: string | null
  spotify_url: string | null
  youtube_url: string | null
  artwork_url: string | null
  hosts: PodcastDiscoveryHost[] | null
  description: string | null
  country: string | null
  language: string | null
  episode_count: number | null
  launch_date: string | null
  latest_episode_date: string | null
  format: string | null
  case_focus: string[] | null
  research_notes: string | null
  sources: PodcastDiscoverySource[] | null
  pros: string[] | null
  cons: string[] | null
  editorial_verdict: string | null
  score: number | null
  matched_podcast_id: string | null
  discovered_at: string
  researched_at: string | null
  status: PodcastDiscoveryStatus
  newsletter_id: string | null
  rejection_reason: string | null
  created_at: string
  updated_at: string
}

export type NewsletterStatus = 'draft' | 'review' | 'approved' | 'sent' | 'archived'

export interface Newsletter {
  id: string
  title: string
  slug: string
  issue_number: number
  publication_date: string
  intro: string | null
  editors_note: string | null
  body: string | null
  conclusion: string | null
  status: NewsletterStatus
  html_content: string | null
  plain_text_content: string | null
  created_at: string
  sent_at: string | null
  sendgrid_campaign_id: string | null
  updated_at: string
  /** Campaign advert in this issue's sponsored slot (migration 044). */
  sponsor_ad_id: string | null
  /** Site-Wide Sponsor's callout, separate from the slot above (migration 053). */
  site_sponsor_ad_id?: string | null
  /** Set the moment sending starts, so one issue can never be sent twice (migration 053). */
  sending_started_at?: string | null
}

export interface NewsletterPodcast {
  id: string
  newsletter_id: string
  podcast_discovery_id: string | null
  podcast_id: string | null
  newsletter_submission_id: string | null
  position: number
  blurb: string | null
  created_at: string
  // Joined fields
  discovery?: PodcastDiscovery
  podcast?: Pick<Podcast, 'title' | 'slug' | 'image_url'>
  submission?: Pick<NewsletterSubmission, 'podcast_name' | 'artwork_url' | 'hosts' | 'podcast_url' | 'website_url' | 'curator_rating' | 'matched_podcast_id'>
}

export type NewsletterSubmissionStatus = 'draft' | 'approved'

export interface NewsletterSubmission {
  id: string
  newsletter_id: string
  podcast_name: string
  normalized_name: string
  podcast_url: string | null
  website_url: string | null
  rss_url: string | null
  hosts: string | null
  description: string | null
  recommendation: string | null
  notes: string | null
  curator_rating: number | null
  artwork_url: string | null
  additional_info: string | null
  status: NewsletterSubmissionStatus
  matched_podcast_id: string | null
  created_at: string
  updated_at: string
}

export type NewsletterEventType = 'open' | 'click' | 'bounce' | 'unsubscribe' | 'group_unsubscribe' | 'spamreport'

export interface NewsletterEvent {
  id: string
  newsletter_id: string | null
  event_type: NewsletterEventType
  email: string
  podcast_id: string | null
  url: string | null
  created_at: string
}

// ============================================================
// UI / Filter types
// ============================================================

export type SortOption = 'highest_rated' | 'newest' | 'trending' | 'most_reviewed' | 'title_asc'

export interface BrowseFilters {
  query?: string
  caseTypes?: string[]
  country?: string
  formatType?: string
  hostStyle?: string
  minBingeFactor?: number
  platform?: string
  sort?: SortOption
}

export interface CategoryMeta {
  slug: string
  label: string
  description: string
  emoji: string
}

export const CATEGORIES: CategoryMeta[] = [
  { slug: 'cold-cases', label: 'Cold Cases', description: 'Decades-old mysteries finally cracked open', emoji: '🧊' },
  { slug: 'missing-persons', label: 'Missing Persons', description: 'Searches that consumed communities', emoji: '🔍' },
  { slug: 'investigative', label: 'Investigative', description: 'Deep journalism that holds power to account', emoji: '📰' },
  { slug: 'serial-killers', label: 'Serial Killers', description: 'The psychology and crimes of history\'s most notorious offenders', emoji: '🔪' },
  { slug: 'cults', label: 'Cults', description: 'High-control groups, charismatic leaders, and the people who got out', emoji: '🕯️' },
  { slug: 'courtroom', label: 'Courtroom', description: 'Trials, appeals, and the machinery of justice', emoji: '⚖️' },
  { slug: 'fraud-scams', label: 'Fraud & Scams', description: 'Con artists, Ponzi schemes, and white-collar crime', emoji: '💰' },
  { slug: 'uk-crime', label: 'UK Crime', description: 'British cases told with British expertise', emoji: '🇬🇧' },
  { slug: 'australian-crime', label: 'Australian Crime', description: 'The dark side of the Lucky Country', emoji: '🦘' },
  { slug: 'binge-worthy', label: 'Binge-worthy', description: 'Serialized stories you cannot stop at one episode', emoji: '🎧' },
]

export const CATEGORY_TO_CASE_TYPES: Record<string, string[]> = {
  // Case types are free text in the database and appear in both
  // "Cold Case" and "Cold case" forms — overlaps() is case-sensitive.
  'cold-cases': ['Cold Case', 'Cold case'],
  'missing-persons': ['Missing Person', 'Missing person'],
  'investigative': ['Investigative'],
  'serial-killers': ['Serial Killer', 'Serial killer', 'Murder', 'Organised Crime'],
  'cults': ['Cult'], // curated via CATEGORY_CURATED_SLUGS — see below
  'courtroom': ['Courtroom', 'Wrongful Conviction', 'Wrongful conviction'],
  'fraud-scams': ['Fraud', 'White-Collar Crime', 'Corporate Fraud', 'Financial Crime', 'Scam'],
  'uk-crime': [], // filtered by country = 'UK'
  'australian-crime': [], // filtered by country = 'AU'
  'binge-worthy': [], // filtered by binge_factor >= 8
}

// Editorial order for categories whose case-type tag is too loose to define
// the list (many cult shows are tagged only "Murder"). When present, the
// category page shows exactly these podcasts, in this order.
export const CATEGORY_CURATED_SLUGS: Record<string, string[]> = {
  cults: [
    'cults',
    'the-clearing',
    'heavens-gate',
    'uncover-cbc',
    'two-faced-john-of-god',
    'conspiracy-theories-cults-and-crimes',
    'crime-conspiracy-cults-and-murder',
  ],
}

export const PLATFORMS = [
  'Apple Podcasts',
  'Spotify',
  'Audible',
  'Amazon Music',
  'iHeart',
  'Pocket Casts',
  'Overcast',
  'Patreon',
  'YouTube',
  'RSS',
  'NPR',
  'BBC Sounds',
  'CBC Listen',
]

// Platform display names that get a clean kebab-case URL (/platform/bbc-sounds)
// instead of the default encoded one — see app/platform/[platform]/page.tsx.
// Every multi-word platform needs an entry: space-encoded paths such as
// /platform/Apple%20Podcasts 404 in production, so they only survive as
// legacy URLs that redirect to the slug.
export const PLATFORM_SLUGS: Record<string, string> = {
  'Apple Podcasts': 'apple-podcasts',
  'Amazon Music': 'amazon-music',
  'Pocket Casts': 'pocket-casts',
  'BBC Sounds': 'bbc-sounds',
  'CBC Listen': 'cbc-listen',
}

/** Canonical path for a platform page — use this rather than building /platform/ URLs by hand. */
export function platformHref(name: string): string {
  return PLATFORM_SLUGS[name] ? `/platform/${PLATFORM_SLUGS[name]}` : `/platform/${encodeURIComponent(name)}`
}

export const COUNTRIES: Record<string, string> = {
  US: 'United States',
  UK: 'United Kingdom',
  AU: 'Australia',
  CA: 'Canada',
  IE: 'Ireland',
  NZ: 'New Zealand',
  ZA: 'South Africa',
  KE: 'Kenya',
  BE: 'Belgium',
  MT: 'Malta',
  BR: 'Brazil',
  PH: 'Philippines',
  IN: 'India',
}
