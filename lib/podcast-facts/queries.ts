import { createAdminClient } from '@/lib/supabase/admin'
import type { PodcastFeedFacts } from './types'

/** Feed facts for one podcast, or null. A missing table or failed read just hides the section. */
export async function getFeedFacts(podcastId: string): Promise<PodcastFeedFacts | null> {
  try {
    const { data } = await createAdminClient().from('podcast_feed_facts').select('*').eq('podcast_id', podcastId).maybeSingle()
    return (data as PodcastFeedFacts | null) ?? null
  } catch {
    return null
  }
}
