import { sanitizeEnv } from '@/lib/utils'
import type { Newsletter } from '@/lib/types/database'
import { REFERRAL_LINK_TAG } from './referral-promo'
import { referralLink } from '@/lib/referrals/code'

const SENDGRID_UNSUBSCRIBE_TOKEN = '%asm_group_unsubscribe_raw_url%'
const RESEND_BATCH_SIZE = 100 // Resend's /emails/batch cap per request

interface Recipient {
  email: string
  referral_code?: string | null
}

/** Swaps the referral placeholder for this recipient's own link (a no-op for issues without one). */
function personalise(content: string, r: Recipient): string {
  return content.split(REFERRAL_LINK_TAG).join(referralLink(r.referral_code ?? ''))
}

/**
 * Sends an approved newsletter issue to a list of active/synced subscribers
 * via Resend's batch email API. Mirrors sendNewsletterCampaignViaSendGrid's
 * signature/return shape so callers can treat the two providers the same way.
 */
export async function sendNewsletterCampaignViaResend(
  newsletter: Pick<Newsletter, 'id' | 'title' | 'html_content' | 'plain_text_content'>,
  recipients: Recipient[]
): Promise<{ campaignId: string; sentCount: number }> {
  const apiKey = process.env.RESEND_API_KEY ? sanitizeEnv(process.env.RESEND_API_KEY) : undefined
  if (!apiKey) throw new Error('RESEND_API_KEY is not configured')
  if (!newsletter.html_content) throw new Error('Newsletter has no generated html_content')
  // Only SendGrid fills in this link. Without it the unsubscribe link is dead, which isn't lawful to send.
  if (newsletter.html_content.includes(SENDGRID_UNSUBSCRIBE_TOKEN)) {
    throw new Error('Not sent: from here the unsubscribe link would not work. Leave the issue approved and the Sunday job will send it, or run the "Weekly Manual Newsletter Send" workflow in GitHub.')
  }
  if (!recipients.length) throw new Error('No active recipients to send to')

  const fromEmail = process.env.RESEND_FROM_EMAIL ? sanitizeEnv(process.env.RESEND_FROM_EMAIL) : 'hello@listentruecrime.com'
  const fromName = process.env.RESEND_FROM_NAME ? sanitizeEnv(process.env.RESEND_FROM_NAME) : 'ListenTrueCrime'

  let lastId = ''
  let sentCount = 0

  for (let i = 0; i < recipients.length; i += RESEND_BATCH_SIZE) {
    const batch = recipients.slice(i, i + RESEND_BATCH_SIZE)

    const res = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(
        batch.map(r => ({
          from: `${fromName} <${fromEmail}>`,
          to: [r.email],
          subject: newsletter.title,
          html: personalise(newsletter.html_content as string, r),
          ...(newsletter.plain_text_content ? { text: personalise(newsletter.plain_text_content, r) } : {}),
          tags: [{ name: 'newsletter_id', value: newsletter.id }],
        }))
      ),
    })

    if (!res.ok) {
      const body = await res.text()
      throw new Error(`Resend batch send error ${res.status}: ${body}`)
    }

    const data = await res.json()
    lastId = data?.data?.[data.data.length - 1]?.id ?? lastId
    sentCount += batch.length
  }

  return { campaignId: lastId || `newsletter-${newsletter.id}`, sentCount }
}
