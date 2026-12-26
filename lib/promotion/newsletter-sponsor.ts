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
export const SITE_SPONSOR_PLACEMENT = 'sponsor_newsletter'

type SponsorAd = Pick<Ad, 'is_active' | 'archived_at' | 'starts_at' | 'ends_at' | 'placements' | 'campaign_id'>
type SponsorCampaign = Pick<PromotionCampaign, 'status' | 'starts_on' | 'ends_on'>

/** Why this advert can't be in the issue dated `publicationDate`, or null when it can. */
export function sponsorProblem(ad: SponsorAd | null, campaign: SponsorCampaign | null, publicationDate: string, now: Date = new Date(), placement: string = SPONSOR_PLACEMENT): string | null {
  if (!ad) return 'The sponsored advert no longer exists'
  if (!ad.campaign_id || !campaign) return 'The sponsored advert is not linked to a campaign'
  if (!ad.placements.includes(placement)) return 'The sponsored advert is not set up for the newsletter'
  if (campaign.status !== 'active' || !campaign.starts_on || !campaign.ends_on) return 'The sponsor’s campaign is not active'
  if (publicationDate < campaign.starts_on || publicationDate > campaign.ends_on) return 'This issue falls outside the sponsor’s agreed dates'
  if (ukToday(now) > campaign.ends_on) return 'The sponsor’s campaign has ended'
  if (!isLive({ ...ad, starts_at: null }, now)) return 'The sponsored advert is switched off or has ended'
  return null
}

export function toNewsletterSponsor(ad: Ad, placement: string = SPONSOR_PLACEMENT): NewsletterSponsor {
  return {
    title: ad.title,
    description: ad.description,
    buttonText: ad.button_text,
    imageUrl: adImageUrl(ad.image_path),
    // Tagged even for our own pages: the tag is how the report finds these clicks
    href: buildTrackedUrl(ad.destination_url, {
      source: AD_SOURCE_SITE, medium: 'email', campaign: ad.utm_campaign || slugifyCampaign(ad.title), content: placement,
    }),
  }
}

export interface IssueSponsor { sponsor: NewsletterSponsor | null; problem: string | null }

/** The issue's sponsor, ready to render, or the reason it must be left out. */
export async function loadIssueSponsor(
  supabase: SupabaseClient,
  issue: { sponsor_ad_id?: string | null; publication_date: string }
): Promise<IssueSponsor> {
  return loadSponsor(supabase, issue.sponsor_ad_id, issue.publication_date, SPONSOR_PLACEMENT)
}

/** The Site-Wide Sponsor's callout for an issue, checked the same way. */
export async function loadSiteSponsor(supabase: SupabaseClient, issue: { site_sponsor_ad_id?: string | null; publication_date: string }): Promise<IssueSponsor> {
  return loadSponsor(supabase, issue.site_sponsor_ad_id, issue.publication_date, SITE_SPONSOR_PLACEMENT)
}

async function loadSponsor(supabase: SupabaseClient, adId: string | null | undefined, publicationDate: string, placement: string): Promise<IssueSponsor> {
  if (!adId) return { sponsor: null, problem: null }
  const { data: ad } = await supabase.from('ads').select('*').eq('id', adId).maybeSingle()
  const { data: campaign } = ad?.campaign_id
    ? await supabase.from('promotion_campaigns').select('status, starts_on, ends_on').eq('id', ad.campaign_id).maybeSingle()
    : { data: null }
  const problem = sponsorProblem(ad as Ad | null, campaign as SponsorCampaign | null, publicationDate, new Date(), placement)
  return problem ? { sponsor: null, problem } : { sponsor: toNewsletterSponsor(ad as Ad, placement), problem: null }
}

/**
 * Puts paid-for adverts into an issue that hasn't been approved: the promotion
 * booked for that Sunday, and the current site sponsor. Never replaces a choice
 * already made, and never touches an approved or sent issue.
 */
export async function attachBookedSponsors<T extends { id: string; publication_date: string; status: string; sponsor_ad_id?: string | null; site_sponsor_ad_id?: string | null }>(supabase: SupabaseClient, issue: T): Promise<T> {
  if (!['draft', 'review'].includes(issue.status)) return issue
  const find = async (placement: string, campaigns: { id: string }[]) => {
    if (!campaigns.length) return null
    const { data } = await supabase.from('ads').select('id, placements').in('campaign_id', campaigns.map(c => c.id)).eq('is_active', true).is('archived_at', null)
    return (data ?? []).find(a => (a.placements as string[]).includes(placement))?.id as string | undefined ?? null
  }
  const patch: { sponsor_ad_id?: string; site_sponsor_ad_id?: string } = {}
  if (!issue.sponsor_ad_id) {
    const { data } = await supabase.from('promotion_campaigns').select('id').eq('status', 'active').eq('newsletter_issue_on', issue.publication_date)
    const ad = await find(SPONSOR_PLACEMENT, data ?? [])
    if (ad) patch.sponsor_ad_id = ad
  }
  if (!issue.site_sponsor_ad_id) {
    const { data } = await supabase.from('promotion_campaigns').select('id').eq('status', 'active').eq('package', 'site_sponsor')
      .lte('starts_on', issue.publication_date).gte('ends_on', issue.publication_date)
    const ad = await find(SITE_SPONSOR_PLACEMENT, data ?? [])
    if (ad) patch.site_sponsor_ad_id = ad
  }
  if (!Object.keys(patch).length) return issue
  const { error } = await supabase.from('newsletters').update(patch).eq('id', issue.id).in('status', ['draft', 'review'])
  return error ? issue : { ...issue, ...patch }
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
  const { data: siteIssues, error: siteError } = await supabase.from('newsletters').select('id').in('site_sponsor_ad_id', adIds).eq('status', 'approved')
  if (siteError) throw new Error(siteError.message)
  for (const issue of [...(issues ?? []), ...(siteIssues ?? [])]) await recomputeNewsletterStatus(supabase, issue.id)
}
