/** A row of podcast_feed_facts (migration 046): what a show's own feed said on checked_on. */
export interface PodcastFeedFacts {
  podcast_id: string
  apple_id: number | null
  apple_url: string | null
  feed_url: string | null
  match_basis: string[]
  feed_title: string | null
  publisher: string | null
  episode_count: number | null
  first_episode_on: string | null
  latest_episode_on: string | null
  median_minutes: number | null
  short_minutes: number | null
  long_minutes: number | null
  episodes_last_90: number | null
  season_count: number | null
  is_explicit: boolean | null
  recent_episodes: { title: string; date: string | null; minutes: number | null }[]
  first_episode_title: string | null
  checked_on: string
  /** Our text fields found to repeat the show's own blurb, so the page attributes them. */
  copied_fields: string[]
  /** Episodes Apple Podcasts lists for the show, when the feed may hold fewer (migration 047). */
  apple_episode_count?: number | null
  /** itunes:type from the feed: 'serial' shows are meant to be heard in order. */
  itunes_type?: 'episodic' | 'serial' | null
}
