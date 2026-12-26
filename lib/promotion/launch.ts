import { randomUUID } from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { AD_BUCKET, AD_IMAGE_LIMITS } from '@/lib/ads/config'
import { PACKAGE_PLACEMENTS, getPlacement } from '@/lib/ads/placements'
import { validateAdImage } from '@/lib/ads/upload'
import { sendPromotionLive } from '@/lib/email/promotion-booking'
import { listenLinks, websiteLink } from '@/lib/platform-urls'
import { nextSunday } from '@/lib/newsletter/week'
import { addDays, paidThrough, ukToday, type PromotionCampaign } from './campaigns'
import { findConflicts, loadPlacedAds } from './inventory'
import { campaignPayments, isVerified, monthsPaid } from './ledger'
import { advertiserLink } from './payments'
import { campaignPackage } from './packages'

// "Launch": turns a paid booking into a running campaign in one step. A person
// (or Grok) still decides that the podcast is suitable; everything after that
// is worked out from the listing and from what was paid.

/** One-off packages with website slots run this long, unless other dates were agreed. */
export const PACKAGE_DAYS = 30

export type LaunchResult = { ok: true; startsOn: string; endsOn: string; issueOn: string | null } | { ok: false; error: string }

const fail = (error: string): LaunchResult => ({ ok: false, error })

/** First Sunday on or after `from` whose promotion slot is free. */
async function freeIssue(db: SupabaseClient, from: string, campaignId: string): Promise<string> {
  const { data, error } = await db.from('promotion_campaigns').select('id, newsletter_issue_on').gte('newsletter_issue_on', from).neq('status', 'cancelled')
  if (error) throw new Error(error.message)
  const { data: issues, error: issuesError } = await db.from('newsletters').select('publication_date').gte('publication_date', from).in('status', ['approved', 'sent'])
  if (issuesError) throw new Error(issuesError.message)
  const taken = new Set([...(issues ?? []).map(i => i.publication_date as string), ...(data ?? []).filter(r => r.id !== campaignId).map(r => r.newsletter_issue_on as string)])
  let day = nextSunday(new Date(`${from}T12:00:00Z`))
  while (taken.has(day)) day = addDays(day, 7)
  return day
}

/** Copies the listing's cover into the advert bucket, checked by its real bytes. */
async function copyArtwork(db: SupabaseClient, url: string): Promise<{ path: string; width: number; height: number }> {
  if (!/^https:\/\//i.test(url)) throw new Error('The listing’s artwork is not a secure link')
  const res = await fetch(url, { signal: AbortSignal.timeout(15_000) })
  if (!res.ok) throw new Error(`The listing’s artwork could not be downloaded (${res.status})`)
  if (Number(res.headers.get('content-length') ?? 0) > AD_IMAGE_LIMITS.maxBytes) throw new Error('The listing’s artwork is over 4 MB')
  const bytes = Buffer.from(await res.arrayBuffer())
  const check = validateAdImage(bytes)
  if (!check.ok) throw new Error(check.error)
  const path = `${randomUUID()}.${check.ext}`
  const { error } = await db.storage.from(AD_BUCKET).upload(path, bytes, { contentType: check.contentType, cacheControl: '31536000', upsert: false })
  if (error) throw new Error(`Artwork upload failed: ${error.message}`)
  return { path, width: check.width, height: check.height }
}

const shorten = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`)

export async function launchCampaign(db: SupabaseClient, id: string, opts: { startsOn?: string | null; now?: Date } = {}): Promise<LaunchResult> {
  const now = opts.now ?? new Date()
  const today = ukToday(now)
  const { data, error } = await db.from('promotion_campaigns')
    .select('*, podcast:podcasts(title, slug, short_description, description, image_url, is_published, platforms, platform_urls, website_url), enquiry:podcast_promotion_enquiries(name, email)')
    .eq('id', id).maybeSingle()
  if (error) return fail(error.message)
  if (!data) return fail('Campaign not found')
  const c = data as PromotionCampaign & { podcast: any; enquiry: { name: string; email: string } | null }
  const pkg = campaignPackage(c.package)
  if (!pkg) return fail('Unknown package')
  if (!['booked', 'agreed'].includes(c.status)) return fail('Only a booked or agreed campaign can be launched')

  const payments = (await campaignPayments(db, id)).filter(isVerified)
  const free = c.is_trial || c.payment_status === 'waived'
  if (!free && !(c.payment_status === 'paid' && payments.some(p => p.kind === 'payment'))) return fail('No verified payment is recorded for this campaign')
  if (c.package !== 'site_sponsor') {
    if (!c.podcast) return fail('Link the podcast’s listing first')
    if (!c.podcast.is_published) return fail('Publish the podcast’s listing first')
  }

  const wanted = opts.startsOn || c.starts_on || c.requested_start_on || today
  const startsOn = wanted < today ? today : wanted
  const placements = PACKAGE_PLACEMENTS[c.package]

  let issueOn = c.newsletter_issue_on ?? null
  if (placements.includes('newsletter_sponsor') && (!issueOn || issueOn < startsOn)) {
    // Today's issue may already be approved or sent, so the earliest is the next one
    issueOn = await freeIssue(db, startsOn === today ? addDays(today, 1) : startsOn, id)
  }

  let endsOn: string
  if (pkg.billing === 'monthly') endsOn = paidThrough(startsOn, Math.max(1, monthsPaid(payments)))
  else if (c.package === 'newsletter') endsOn = issueOn!
  else endsOn = c.ends_on && c.ends_on > startsOn ? c.ends_on : addDays(startsOn, PACKAGE_DAYS - 1)
  if (issueOn && issueOn > endsOn) endsOn = issueOn

  const { data: ads, error: adsError } = await db.from('ads').select('id, placements, is_active, archived_at').eq('campaign_id', id).is('archived_at', null)
  if (adsError) return fail(adsError.message)

  if (!ads?.length && c.package === 'site_sponsor') return fail('Add the sponsor’s advert first: artwork, wording and link')
  const conflicts = findConflicts(
    { campaign: { id, name: c.name, podcast_id: c.podcast_id, status: 'active', starts_on: startsOn, ends_on: endsOn }, placements: ads?.length ? ads.flatMap(a => a.placements as string[]) : placements },
    await loadPlacedAds(db))
  if (conflicts.length) return fail(conflicts.join(' '))

  if (!ads?.length) {
    const links = listenLinks(c.podcast.platforms, c.podcast.platform_urls)
    const destination = links[0]?.url ?? websiteLink(c.podcast.website_url)
    if (!destination?.startsWith('https://')) return fail('The listing has no listening link or website to send people to. Add one first')
    if (!c.podcast.image_url) return fail('The listing has no artwork. Add it, or create the advert by hand')
    let art
    try {
      art = await copyArtwork(db, c.podcast.image_url)
    } catch (e) {
      return fail(`${e instanceof Error ? e.message : 'Artwork problem'} Create the advert by hand instead.`)
    }
    const { error: adError } = await db.from('ads').insert({
      campaign_id: id, title: shorten(c.podcast.title, 80), description: shorten(c.podcast.short_description || c.podcast.description || '', 220) || null,
      destination_url: destination, button_text: 'Listen now', image_path: art.path, image_alt: `${c.podcast.title} cover art`.slice(0, 200),
      image_width: art.width, image_height: art.height, placements, sort_order: 10, is_active: true,
    })
    if (adError) return fail(adError.message)
  } else if (!ads.some(a => a.is_active)) {
    return fail('This campaign’s advert is switched off. Turn it on first')
  }

  const { data: updated, error: writeError } = await db.from('promotion_campaigns').update({
    status: 'active', starts_on: startsOn, ends_on: endsOn, newsletter_issue_on: issueOn, accepted_on: c.accepted_on ?? today,
  }).eq('id', id).in('status', ['booked', 'agreed']).select('id')
  if (writeError) {
    return fail(writeError.code === '23505' ? 'That newsletter issue has just been taken. Try again' : writeError.message)
  }
  if (!updated?.length) return fail('This campaign has just been changed by someone else')

  if (c.enquiry?.email) {
    await sendPromotionLive({
      to: c.enquiry.email, contactName: c.enquiry.name, podcastName: c.name, startsOn, endsOn, renews: Boolean(c.stripe_subscription_id) && !c.cancel_at_period_end, issueOn,
      placements: placements.map(k => (getPlacement(k)?.label ?? k).replace(/^(Promoted|Site sponsor|Newsletter): /, '')), manageUrl: advertiserLink(c.advertiser_token!),
    })
  }
  return { ok: true, startsOn, endsOn, issueOn }
}
