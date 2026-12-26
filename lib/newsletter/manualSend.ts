import type { SupabaseClient } from '@supabase/supabase-js'
import { renderNewsletterHtml, renderNewsletterPlainText, type NewsletterRenderItem, type NewsletterRenderInput, type NewsletterSponsor } from './render'
import { sendNewsletterCampaign } from '@/lib/email/newsletter-campaign'
import { loadIssueSponsor, loadSiteSponsor } from '@/lib/promotion/newsletter-sponsor'
import type { Newsletter, NewsletterSubmission } from '@/lib/types/database'

/**
 * Curator-supplied fields, joined into the same 2-3 paragraph shape as the
 * AI-discovery blurb (what it is / why it was picked / who it's for) — every
 * field the curator actually typed ends up in the sent newsletter, instead
 * of picking one field and silently dropping the rest.
 */
export function composeSubmissionBlurb(s: Pick<NewsletterSubmission, 'description' | 'recommendation' | 'additional_info'>): string {
  return [s.description, s.recommendation, s.additional_info]
    .map(part => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join('\n\n')
}

async function buildRenderItems(supabase: SupabaseClient, approved: NewsletterSubmission[]): Promise<NewsletterRenderItem[]> {
  // Parallelized rather than one lookup at a time — this function sits on
  // the critical path before the actual SendGrid call, and serverless
  // functions have a hard wall-clock timeout.
  const slugs = await Promise.all(approved.map(async s => {
    if (!s.matched_podcast_id) return null
    const { data: existing } = await supabase.from('podcasts').select('slug').eq('id', s.matched_podcast_id).single()
    return existing?.slug ?? null
  }))

  return approved.map((s, i) => ({
    position: i + 1,
    title: s.podcast_name,
    slug: slugs[i],
    artworkUrl: s.artwork_url,
    hosts: s.hosts,
    format: null,
    episodeCount: null,
    score: s.curator_rating,
    blurb: composeSubmissionBlurb(s),
    appleUrl: null,
    spotifyUrl: null,
    listenUrl: s.podcast_url,
    websiteUrl: s.website_url,
  }))
}

function newsletterRenderInput(n: Newsletter, items: NewsletterRenderItem[], sponsor: NewsletterSponsor | null, siteSponsor: NewsletterSponsor | null): NewsletterRenderInput {
  return { title: n.title, intro: n.intro, editorsNote: n.editors_note, body: n.body, conclusion: n.conclusion, sponsor, siteSponsor, items }
}

async function loadApprovedSubmissions(supabase: SupabaseClient, newsletterId: string): Promise<NewsletterSubmission[]> {
  const { data: submissions } = await supabase
    .from('newsletter_submissions')
    .select('*')
    .eq('newsletter_id', newsletterId)
    .order('created_at', { ascending: true })
  return (submissions ?? []).filter(s => s.status === 'approved')
}

/**
 * Renders a preview of the newsletter from whatever's currently approved —
 * no side effects (no DB writes, no send). Used by both the admin
 * "Preview" button and can be called with any subset of approved picks,
 * even fewer than 5, so a curator can check formatting mid-week.
 */
export async function previewManualNewsletter(supabase: SupabaseClient, newsletterId: string): Promise<{ newsletter: Newsletter; html: string }> {
  const { data: newsletter } = await supabase.from('newsletters').select('*').eq('id', newsletterId).single()
  if (!newsletter) throw new Error('Newsletter not found')

  const approved = await loadApprovedSubmissions(supabase, newsletterId)
  const items = await buildRenderItems(supabase, approved)
  const [{ sponsor }, { sponsor: siteSponsor }] = await Promise.all([loadIssueSponsor(supabase, newsletter), loadSiteSponsor(supabase, newsletter)])
  const input: NewsletterRenderInput = newsletterRenderInput(newsletter, items, sponsor, siteSponsor)
  return { newsletter, html: renderNewsletterHtml(input) }
}

/** Resend's batch size, the smaller of the two providers. Up to this many go out in one request, or not at all. */
const SINGLE_REQUEST_LIMIT = 100

export type SendResult =
  | { ok: true; sentCount: number; campaignId: string; sponsorLeftOut: string | null }
  | { ok: false; reason: 'not_ready'; approvedCount: number; explicitlyApproved: boolean }
  | { ok: false; reason: 'no_subscribers' }
  | { ok: false; reason: 'already_sending'; since: string | null }

/**
 * The one place that actually sends a manually-curated newsletter. Called
 * both by the Sunday GitHub Action (scripts/newsletter/weekly-send.ts) and
 * by the admin "Send Now" button — kept as a single function so the two
 * paths can never drift into producing different content for the same
 * newsletter.
 */
export async function sendApprovedManualNewsletter(supabase: SupabaseClient, newsletterId: string): Promise<SendResult> {
  const { data: newsletter } = await supabase.from('newsletters').select('*').eq('id', newsletterId).single()
  if (!newsletter) throw new Error('Newsletter not found')

  const approved = await loadApprovedSubmissions(supabase, newsletterId)

  if (newsletter.status !== 'approved' || approved.length !== 5) {
    return { ok: false, reason: 'not_ready', approvedCount: approved.length, explicitlyApproved: newsletter.status === 'approved' }
  }

  const items = await buildRenderItems(supabase, approved)

  // Idempotent by design: delete-then-insert instead of appending, so a
  // retried/interrupted send (e.g. a prior attempt that crashed or timed
  // out partway) can never leave duplicate podcasts in this newsletter's
  // archive page. Single bulk insert instead of one round trip per podcast.
  await supabase.from('newsletter_podcasts').delete().eq('newsletter_id', newsletterId)
  await supabase.from('newsletter_podcasts').insert(
    approved.map((s, i) => ({
      newsletter_id: newsletterId,
      podcast_id: s.matched_podcast_id ?? null,
      newsletter_submission_id: s.id,
      position: i + 1,
      blurb: items[i].blurb,
    }))
  )

  // Re-checked at the moment of sending: a campaign that was paused, cancelled
  // or ran out after approval is left out rather than holding up the issue.
  const { sponsor, problem: sponsorLeftOut } = await loadIssueSponsor(supabase, newsletter)
  if (sponsorLeftOut) {
    console.warn(`Sponsored slot left out of issue #${newsletter.issue_number}: ${sponsorLeftOut}`)
    await supabase.from('newsletters').update({ sponsor_ad_id: null }).eq('id', newsletterId) // so reports never claim it ran
  }

  const { sponsor: siteSponsor, problem: siteSponsorLeftOut } = await loadSiteSponsor(supabase, newsletter)
  if (siteSponsorLeftOut) {
    console.warn(`Site sponsor left out of issue #${newsletter.issue_number}: ${siteSponsorLeftOut}`)
    await supabase.from('newsletters').update({ site_sponsor_ad_id: null }).eq('id', newsletterId)
  }

  const input: NewsletterRenderInput = newsletterRenderInput(newsletter, items, sponsor, siteSponsor)
  const html_content = renderNewsletterHtml(input)
  const plain_text_content = renderNewsletterPlainText(input)
  await supabase.from('newsletters').update({ html_content, plain_text_content }).eq('id', newsletterId)

  const { data: subscribers } = await supabase.from('newsletter_subscribers').select('email, referral_code').eq('status', 'active')
  if (!subscribers?.length) return { ok: false, reason: 'no_subscribers' }

  // Only one sender can take the issue. "Send now", the Sunday job and a second
  // run of either all pass through here, so subscribers never get two copies.
  const { data: claimed, error: claimError } = await supabase.from('newsletters').update({ sending_started_at: new Date().toISOString() })
    .eq('id', newsletterId).eq('status', 'approved').is('sending_started_at', null).select('id')
  if (claimError) throw new Error(`Could not start sending: ${claimError.message}`)
  if (!claimed?.length) return { ok: false, reason: 'already_sending', since: newsletter.sending_started_at ?? null }

  let sent: { campaignId: string; sentCount: number }
  try {
    sent = await sendNewsletterCampaign({ ...newsletter, html_content, plain_text_content }, subscribers)
  } catch (err) {
    // Refused outright and small enough for one request: nobody got it, so a retry
    // is safe. Otherwise some may have, so the issue stays locked until someone
    // checks the email provider and approves it again.
    const message = err instanceof Error ? err.message : ''
    const refused = message.startsWith('Not sent:') || (/error [45]\d\d/.test(message) && subscribers.length <= SINGLE_REQUEST_LIMIT)
    if (refused) await supabase.from('newsletters').update({ sending_started_at: null }).eq('id', newsletterId)
    throw err
  }
  const { campaignId, sentCount } = sent

  await supabase
    .from('newsletters')
    .update({ status: 'sent', sent_at: new Date().toISOString(), sendgrid_campaign_id: campaignId })
    .eq('id', newsletterId)

  return { ok: true, sentCount, campaignId, sponsorLeftOut: [sponsorLeftOut, siteSponsorLeftOut].filter(Boolean).join('. ') || null }
}
