import type { SupabaseClient } from '@supabase/supabase-js'
import { getPlacement } from '@/lib/ads/placements'
import type { CampaignSchedule } from './campaigns'

// Stops promoted slots being sold twice. Each promoted placement holds a fixed
// number of adverts (maxAds, currently 1); a campaign reserves its placements
// for its agreed dates from the moment it is marked agreed. The page itself
// also never renders more than maxAds, whatever the data says.

interface ReservingCampaign extends CampaignSchedule {
  id: string
  name: string
  podcast_id: string | null
}

export interface PlacedAd {
  id: string
  title: string
  placements: string[]
  campaign_id: string
  campaign: ReservingCampaign | null
}

const reserves = (c: CampaignSchedule) => ['agreed', 'active', 'paused'].includes(c.status) && !!c.starts_on && !!c.ends_on

const overlaps = (a: CampaignSchedule, b: CampaignSchedule) => a.starts_on! <= b.ends_on! && b.starts_on! <= a.ends_on!

/** One message per placement that is already full for the target's dates. */
export function findConflicts(
  target: { campaign: ReservingCampaign; placements: string[]; adId?: string },
  ads: PlacedAd[]
): string[] {
  const messages: string[] = []
  for (const key of Array.from(new Set(target.placements))) {
    const placement = getPlacement(key)
    // The newsletter holds one sponsor per issue, so dates can't clash there
    if (!placement?.promoted || placement.channel === 'newsletter') continue
    const taken = ads.filter(ad => {
      if (ad.id === target.adId || !ad.placements.includes(key) || !ad.campaign) return false
      if (ad.campaign_id === target.campaign.id) return target.adId !== undefined // two adverts of one campaign in one slot
      if (placement.scope === 'own_podcast' && ad.campaign.podcast_id !== target.campaign.podcast_id) return false
      return reserves(ad.campaign) && reserves(target.campaign) && overlaps(ad.campaign, target.campaign)
    })
    if (taken.length >= placement.maxAds) {
      const by = taken[0]
      messages.push(`"${placement.label}" is already taken by "${by.title}" (${by.campaign!.name}, ${by.campaign!.starts_on ?? 'no start'} to ${by.campaign!.ends_on ?? 'no end'}).`)
    }
  }
  return messages
}

/** Every campaign advert that isn't archived. Throws on a database error so a check can't pass by accident. */
export async function loadPlacedAds(admin: SupabaseClient): Promise<PlacedAd[]> {
  const { data, error } = await admin
    .from('ads')
    .select('id, title, placements, campaign_id, campaign:promotion_campaigns(id, name, status, starts_on, ends_on, podcast_id)')
    .not('campaign_id', 'is', null)
    .is('archived_at', null)
  if (error) throw new Error(error.message)
  return (data ?? []) as unknown as PlacedAd[]
}

/** Why a campaign advert can't take these placements, or null when it can. */
export async function adConflict(admin: SupabaseClient, campaignId: string, ad: { placements: string[]; adId?: string }): Promise<string | null> {
  const { data: campaign } = await admin
    .from('promotion_campaigns')
    .select('id, name, status, starts_on, ends_on, podcast_id')
    .eq('id', campaignId)
    .maybeSingle()
  if (!campaign) return 'That campaign no longer exists'
  try {
    // A new advert has no id yet; '' still counts as "one advert", so it is checked against its own campaign too
    const conflicts = findConflicts({ campaign: campaign as ReservingCampaign, placements: ad.placements, adId: ad.adId ?? '' }, await loadPlacedAds(admin))
    return conflicts.length ? conflicts.join(' ') : null
  } catch {
    return 'Could not check whether the slot is free. Try again.'
  }
}
