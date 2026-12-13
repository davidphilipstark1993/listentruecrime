import type { SupabaseClient } from '@supabase/supabase-js'
import { AD_SOURCE_SITE, adImageUrl } from '@/lib/ads/config'
import { isLive } from '@/lib/ads/schedule'
import type { Ad } from '@/lib/ads/types'
import { buildTrackedUrl, slugifyCampaign } from '@/lib/ads/utm'
import type { NewsletterSponsor } from '@/lib/newsletter/render'
import { recomputeNewsletterStatus } from '@/lib/newsletter/week'
import { ukToday, type PromotionCampaign } from './campaigns'

// The sponsored slot in the weekly newsletter: at most one per issue, chosen by
// an admin, and only ever sent by the existing approve-then-send flow.

export const SPONSOR_PLACEMENT = 'newsletter_sponsor'

type SponsorAd = Pick<Ad, 'is_active' | 'archived_at' | 'starts_at' | 'ends_at' | 'placements' | 'campaign_id'>
type SponsorCampaign = Pick<PromotionCampaign, 'status' | 'starts_on' | 'ends_on'>

/** Why this advert can't be in the issue dated `publicationDate`, or null when it can. */
export function sponsorProblem(ad: SponsorAd | null, campaign: SponsorCampaign | null, publicationDate: string, now: Date = new Date()): string | null {
  if (!ad) return 'The sponsored advert no longer exists'
  if (!ad.campaign_id || !campaign) return 'The sponsored advert is not linked to a campaign'
  if (!ad.placements.includes(SPONSOR_PLACEMENT)) return 'The sponsored advert is not set up for the newsletter'
  if (campaign.status !== 'active' || !campaign.starts_on || !campaign.ends_on) return 'The sponsor’s campaign is not active'
  if (publicationDate < campaign.starts_on || publicationDate > campaign.ends_on) return 'This issue falls outside the sponsor’s agreed dates'
  if (ukToday(now) > campaign.ends_on) return 'The sponsor’s campaign has ended'
  if (!isLive({ ...ad, starts_at: null }, now)) return 'The sponsored advert is switched off or has ended'
  return null
}

export function toNewsletterSponsor(ad: Ad): NewsletterSponsor {
  return {
    title: ad.title,
    description: ad.description,
    buttonText: ad.button_text,
    imageUrl: adImageUrl(ad.image_path),
    // Tagged even for our own pages: the tag is how the report finds these clicks
    href: buildTrackedUrl(ad.destination_url, {
      source: AD_SOURCE_SITE, medium: 'email', campaign: ad.utm_campaign || slugifyCampaign(ad.title), content: SPONSOR_PLACEMENT,
    }),
  }
}

export interface IssueSponsor { sponsor: NewsletterSponsor | null; problem: string | null }

/** The issue's sponsor, ready to render, or the reason it must be left out. */
export async function loadIssueSponsor(
  supabase: SupabaseClient,
  issue: { sponsor_ad_id?: string | null; publication_date: string }
): Promise<IssueSponsor> {
  if (!issue.sponsor_ad_id) return { sponsor: null, problem: null }
  const { data: ad } = await supabase.from('ads').select('*').eq('id', issue.sponsor_ad_id).maybeSingle()
  const { data: campaign } = ad?.campaign_id
    ? await supabase.from('promotion_campaigns').select('status, starts_on, ends_on').eq('id', ad.campaign_id).maybeSingle()
    : { data: null }
  const problem = sponsorProblem(ad as Ad | null, campaign as SponsorCampaign | null, issue.publication_date)
  return problem ? { sponsor: null, problem } : { sponsor: toNewsletterSponsor(ad as Ad), problem: null }
}

/** Adverts that could sponsor an issue on this date, for the admin dropdown. */
export async function sponsorOptions(supabase: SupabaseClient, publicationDate: string): Promise<{ id: string; title: string; campaign: string }[]> {
  const { data: campaigns } = await supabase.from('promotion_campaigns').select('id, name, status, starts_on, ends_on').eq('status', 'active')
  if (!campaigns?.length) return []
  const { data: ads } = await supabase.from('ads').select('*').in('campaign_id', campaigns.map(c => c.id))
  return ((ads ?? []) as Ad[]).flatMap(ad => {
    const campaign = campaigns.find(c => c.id === ad.campaign_id)!
    return sponsorProblem(ad, campaign as SponsorCampaign, publicationDate) ? [] : [{ id: ad.id, title: ad.title, campaign: campaign.name as string }]
  })
}

/**
 * Call after changing an advert or campaign. Any unsent issue it sponsors drops
 * out of "approved", so a changed advert can't go out without being looked at.
 */
export async function reopenSponsoredIssues(supabase: SupabaseClient, adIds: string[]): Promise<void> {
  if (!adIds.length) return
  const { data: issues, error } = await supabase.from('newsletters').select('id').in('sponsor_ad_id', adIds).eq('status', 'approved')
  if (error) throw new Error(error.message)
  for (const issue of issues ?? []) await recomputeNewsletterStatus(supabase, issue.id)
}
