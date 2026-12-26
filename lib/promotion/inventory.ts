import type { SupabaseClient } from '@supabase/supabase-js'
import { getPlacement, type AdPlacement } from '@/lib/ads/placements'
import type { CampaignSchedule } from './campaigns'

// Stops promoted slots being oversold. Shared slots hold up to `capacity`
// campaigns over the same dates; the rest hold one. A campaign reserves its
// placements for its agreed dates from the moment it is marked agreed. The page itself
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
    // Newsletter slots are booked by issue: the database allows one campaign per newsletter_issue_on
    if (!placement?.promoted || (placement.channel === 'newsletter' && !placement.sponsor)) continue
    const taken = ads.filter(ad => {
      if (ad.id === target.adId || !ad.placements.includes(key) || !ad.campaign) return false
      if (ad.campaign_id === target.campaign.id) return target.adId !== undefined // two adverts of one campaign in one slot
      if (placement.scope === 'own_podcast' && ad.campaign.podcast_id !== target.campaign.podcast_id) return false
      return reserves(ad.campaign) && reserves(target.campaign) && overlaps(ad.campaign, target.campaign)
    })
    const own = taken.find(ad => ad.campaign_id === target.campaign.id)
    if (own) {
      messages.push(`"${placement.label}" already shows this campaign's advert "${own.title}".`)
      continue
    }
    const capacity = placement.capacity ?? placement.maxAds
    if (taken.length >= capacity) {
      if (capacity > 1) {
        messages.push(`"${placement.label}" is full: ${taken.length} of ${capacity} places are booked over these dates.`)
        continue
      }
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

export interface SlotAvailability { key: string; label: string; where: string; capacity: number; booked: number; free: number; campaigns: string[] }

/** How full each promoted slot is on a given day, for the inventory page, the media kit and Grok. */
export function slotAvailability(ads: PlacedAd[], day: string, placements: readonly AdPlacement[]): SlotAvailability[] {
  return placements.filter(p => p.promoted && p.scope !== 'own_podcast' && p.key !== 'newsletter_sponsor').map(p => {
    const names = Array.from(new Map(ads
      .filter(a => a.placements.includes(p.key) && a.campaign && reserves(a.campaign) && a.campaign.starts_on! <= day && a.campaign.ends_on! >= day)
      .map(a => [a.campaign_id, a.campaign!.name])).values())
    const capacity = p.capacity ?? p.maxAds
    return { key: p.key, label: p.label, where: p.where, capacity, booked: names.length, free: Math.max(0, capacity - names.length), campaigns: names }
  })
}
