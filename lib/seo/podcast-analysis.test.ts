import { describe, it, expect } from 'vitest'
import { getPodcastNarrative } from './podcast-analysis'
import type { Podcast, RatingStats } from '@/lib/types/database'

const base = {
  id: 'test-id',
  title: 'Trace of Suspicion',
  slug: 'trace-of-suspicion-dateline',
  description: null,
  short_description: null,
  image_url: null,
  country: null,
  case_types: ['Murder', 'Forensic Science'],
  format_type: 'Serialized' as const,
  host_style: null,
  factual_style: null,
  binge_factor: null,
  episode_length: null,
  episode_count: '6 episodes',
  best_episode_to_start: null,
  platforms: null,
  if_you_liked_this: null,
  is_featured: false,
  is_published: true,
  newsletter_worthy_summary:
    'A case built on forensic toxicology and a murder conviction later overturned: classic Dateline territory.',
  quick_verdict: 'Good if forensic toxicology and overturned convictions interest you',
  host_name: null,
  host_bio: null,
  website_url: null,
  producer: null,
  rating: null,
  rating_is_provisional: false,
  platform_urls: null,
  country_name: null,
  seo_title: null,
  meta_description: null,
  og_title: null,
  og_description: null,
  canonical_url: null,
  noindex: false,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
} satisfies Podcast

describe('getPodcastNarrative', () => {
  it('describes a serialized show as covering one case in depth across episodes', () => {
    const narrative = getPodcastNarrative(base, null)
    expect(narrative).toBe(
      'A case built on forensic toxicology and a murder conviction later overturned: classic Dateline territory. It follows a serialized format, covering one case in depth across episodes.',
    )
    expect(narrative).not.toContain('each season covers one case')
  })

  it('does not add the serialized sentence for non-serialized shows', () => {
    const narrative = getPodcastNarrative({ ...base, format_type: 'Episodic' }, null)
    expect(narrative).toBe(
      'A case built on forensic toxicology and a murder conviction later overturned: classic Dateline territory.',
    )
  })

  it('appends community ratings without changing the serialized wording', () => {
    const stats: RatingStats = {
      podcast_id: 'test-id',
      rating_count: 3,
      avg_storytelling: null,
      avg_research: null,
      avg_host_quality: null,
      avg_production: null,
      avg_binge_factor: null,
      avg_factual_accuracy: null,
      avg_overall: 8.2,
    }
    const narrative = getPodcastNarrative(base, stats)
    expect(narrative).toContain('Our community has rated it 8.2/10 across 3 listener ratings.')
    expect(narrative).toContain('It follows a serialized format, covering one case in depth across episodes.')
    expect(narrative).not.toContain('each season covers one case')
  })
})
