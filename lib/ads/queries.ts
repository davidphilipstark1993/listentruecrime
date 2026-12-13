import { cache } from 'react'
import { createAdminClient } from '@/lib/supabase/admin'
import { withinCampaign, type CampaignSchedule } from '@/lib/promotion/campaigns'
import type { PromotedPodcast } from '@/lib/promotion/relevance'
import { adImageUrl } from './config'
import { getPlacement, type AdPlacement } from './placements'
import { isLive } from './schedule'
import { adLink } from './utm'
import type { Ad, PublicAd } from './types'

// Pages that show adverts are statically cached (ISR, up to an hour). So the
// server also sends adverts that START within this horizon, marked
// visibleAtRender=false; the browser reveals them at their exact start time.
// Adverts that END are hidden by the browser at their exact end time. Pausing,
// archiving or deleting revalidates the whole site immediately.
const START_HORIZON_MS = 2 * 60 * 60 * 1000

/** An advert plus what its campaign (if any) says about when and where it may run. */
export interface PoolAd extends Ad {
  campaign: (CampaignSchedule & { podcast_id: string | null; podcast: PromotedPodcast | null }) | null
}

/** Narrows a promoted slot to the page it is on. */
export interface SlotContext {
  /** The podcast whose profile this is (own_podcast slots). */
  podcastId?: string
  /** Relevance test, e.g. "does this podcast belong in this category?" */
  isRelevant?: (podcast: PromotedPodcast) => boolean
}

// One query per render, shared by every <AdSlot> on the page. Never throws:
// if the table is missing or Supabase hiccups, the page simply has no adverts.
const getCandidatePool = cache(async (): Promise<PoolAd[]> => {
  try {
    const now = new Date()
    const horizon = new Date(now.getTime() + START_HORIZON_MS).toISOString()
    const { data, error } = await createAdminClient()
      .from('ads')
      .select('*, campaign:promotion_campaigns(status, starts_on, ends_on, podcast_id, podcast:podcasts(slug, country, case_types))')
      .eq('is_active', true)
      .is('archived_at', null)
      .or(`ends_at.is.null,ends_at.gt.${now.toISOString()}`)
      .or(`starts_at.is.null,starts_at.lte.${horizon}`)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })
    if (error) {
      console.error('Ads query error:', error.message)
      return []
    }
    return (data ?? [])
      .map(ad => withinCampaign(ad as unknown as PoolAd))
      .filter((ad): ad is PoolAd => ad !== null && (!ad.ends_at || new Date(ad.ends_at) > now) && (!ad.starts_at || new Date(ad.starts_at) <= new Date(horizon)))
  } catch (e) {
    console.error('Ads query failed:', e)
    return []
  }
})

export function toPublicAd(ad: Ad, placement: string, now: Date = new Date()): PublicAd {
  return {
    id: ad.id,
    title: ad.title,
    description: ad.description,
    ...adLink(ad, placement, Boolean(ad.campaign_id)),
    sponsored: Boolean(ad.campaign_id),
    buttonText: ad.button_text,
    imageUrl: adImageUrl(ad.image_path),
    imageAlt: ad.image_alt ?? '',
    width: ad.image_width,
    height: ad.image_height,
    startsAt: ad.starts_at,
    endsAt: ad.ends_at,
    visibleAtRender: isLive(ad, now),
  }
}

/** Whether an advert from the pool may appear in a slot on this page. */
export function fitsSlot(ad: PoolAd, placement: AdPlacement, ctx: SlotContext = {}): boolean {
  if (!ad.placements.includes(placement.key)) return false
  if (Boolean(ad.campaign_id) !== Boolean(placement.promoted)) return false
  if (placement.scope === 'own_podcast' && (!ctx.podcastId || ad.campaign?.podcast_id !== ctx.podcastId)) return false
  if (ctx.isRelevant && !(ad.campaign?.podcast && ctx.isRelevant(ad.campaign.podcast))) return false
  return true
}

export async function getAdsForPlacement(placement: string, ctx?: SlotContext): Promise<PublicAd[]> {
  const def = getPlacement(placement)
  if (!def || def.channel === 'newsletter') return []
  const now = new Date()
  const pool = await getCandidatePool()
  return pool.filter(a => fitsSlot(a, def, ctx)).map(a => toPublicAd(a, placement, now))
}
