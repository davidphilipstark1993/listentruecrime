import type { SupabaseClient } from '@supabase/supabase-js'
import { BEST_PICKS, orderPicks } from '@/lib/best-page-picks'
import { sendLeadMagnetEmail, type LeadMagnetPodcast } from '@/lib/email/lead-magnet'
import { sendSendGridWelcomeEmail } from '@/lib/email/sendgrid'
import { subscribeSendGrid } from '@/lib/email/sendgrid-contacts'
import { wantsTop10 } from '@/lib/newsletter/lead-magnet-source'
import { referralLink } from '@/lib/referrals/code'

/**
 * Runs once a subscriber has confirmed their address: syncs them to the
 * configured provider and sends the welcome / lead-magnet email. Nothing here
 * may throw, because the subscriber's confirmed state is already saved.
 *
 * Which email they get:
 *   NEWSLETTER_PROVIDER=sendgrid  the Top 10 if a form promised it, else the welcome
 *   otherwise, with Resend        the Top 10, always
 *   otherwise, SendGrid key only  the Top 10 if a form promised it, else nothing
 */
export async function activateSubscriber(supabase: SupabaseClient, email: string, firstName?: string | null): Promise<void> {
  const provider = process.env.NEWSLETTER_PROVIDER ?? 'supabase'

  // '*' so that this still works if a newer column (utm_source) hasn't been added yet.
  let sub: Record<string, any> | null = null
  try {
    const { data } = await supabase.from('newsletter_subscribers').select('*').eq('email', email).maybeSingle()
    sub = data
  } catch (err) {
    console.error('Subscriber lookup error:', err)
  }
  // Every subscriber has a referral code; the welcome email tells them their share link.
  const shareLink = sub?.referral_code ? referralLink(sub.referral_code) : null

  try {
    if (provider === 'sendgrid') {
      const jobId = await subscribeSendGrid(email, firstName, { source: sub?.source, utmSource: sub?.utm_source })
      await supabase.from('newsletter_subscribers').update({ sendgrid_synced: true, sendgrid_contact_id: jobId }).eq('email', email)
    } else if (provider === 'beehiiv') {
      await subscribeBeehiiv(email)
    } else if (provider === 'convertkit') {
      await subscribeConvertKit(email)
    } else if (provider === 'mailchimp') {
      await subscribeMailchimp(email)
    }
  } catch (err) {
    // Retryable later via the admin "Retry SendGrid sync" action.
    console.error(`Newsletter provider (${provider}) sync error:`, err)
  }

  // Sends below are awaited: on serverless the function is frozen once the response is sent.
  const promised = wantsTop10(sub)
  const sendgridIsProvider = provider === 'sendgrid' && Boolean(process.env.SENDGRID_API_KEY)
  const transport = sendgridIsProvider ? 'sendgrid' : process.env.RESEND_API_KEY ? 'resend' : process.env.SENDGRID_API_KEY ? 'sendgrid' : null

  if (transport && (promised || transport === 'resend')) {
    try {
      const podcasts = await getTop10(supabase)
      if (podcasts.length) {
        await sendLeadMagnetEmail(email, podcasts, shareLink, transport)
        if (sendgridIsProvider) await markWelcomed(supabase, email)
        return // this is their first email; they don't get a welcome as well
      }
    } catch (err) {
      console.error('Lead magnet email error:', err)
    }
  }

  if (sendgridIsProvider) {
    try {
      await sendSendGridWelcomeEmail(email, firstName, shareLink)
      await markWelcomed(supabase, email)
    } catch (err) {
      console.error('SendGrid welcome email error:', err)
    }
  }
}

async function markWelcomed(supabase: SupabaseClient, email: string) {
  await supabase.from('newsletter_subscribers').update({ welcome_sent: true }).eq('email', email)
}

/**
 * The first ten of the hand-ranked list on /best-true-crime-podcasts. Not "top
 * ten by binge_factor": unrated shows sort first there, and dozens tie on 9.
 */
async function getTop10(supabase: SupabaseClient): Promise<LeadMagnetPodcast[]> {
  const { data, error } = await supabase
    .from('podcasts')
    .select('title, slug, short_description, quick_verdict, binge_factor, case_types, best_episode_to_start')
    .in('slug', BEST_PICKS)
    .eq('is_published', true)
  if (error) throw new Error(`Top 10 lookup failed: ${error.message}`)
  return orderPicks((data ?? []) as LeadMagnetPodcast[]).slice(0, 10)
}

async function subscribeBeehiiv(email: string) {
  const res = await fetch(
    `https://api.beehiiv.com/v2/publications/${process.env.BEEHIIV_PUBLICATION_ID}/subscriptions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.BEEHIIV_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, reactivate_existing: true, send_welcome_email: true }),
    }
  )
  if (!res.ok) throw new Error('Beehiiv API error')
}

async function subscribeConvertKit(email: string) {
  const res = await fetch(
    `https://api.convertkit.com/v3/forms/${process.env.CONVERTKIT_FORM_ID}/subscribe`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: process.env.CONVERTKIT_API_KEY, email }),
    }
  )
  if (!res.ok) throw new Error('ConvertKit API error')
}

async function subscribeMailchimp(email: string) {
  const server = process.env.MAILCHIMP_SERVER_PREFIX
  const listId = process.env.MAILCHIMP_LIST_ID
  const res = await fetch(
    `https://${server}.api.mailchimp.com/3.0/lists/${listId}/members`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`any:${process.env.MAILCHIMP_API_KEY}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email_address: email, status: 'subscribed' }),
    }
  )
  // 400 with "Member Exists" is not a real error
  if (!res.ok && res.status !== 400) throw new Error('Mailchimp API error')
}
