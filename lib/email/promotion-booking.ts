import { BASE } from '@/lib/seo/config'
import { PROMOTE_CONTACT_PATH, type PromotionPackage } from '@/lib/promotion/packages'
import { sendEmail } from './promotion-enquiry'

// Buyer confirmation for a paid self-serve promotion booking. Transactional,
// so it never uses the newsletter unsubscribe group. Same SendGrid-then-Resend
// sender as the enquiry emails.

export async function sendPromotionBookingConfirmation(args: {
  to: string
  contactName: string | null
  podcastName: string
  pkg: PromotionPackage
  requestedStart: string | null
  /** Overrides the price shown, e.g. for an intro first month. */
  priceLabel?: string
}): Promise<boolean> {
  const { to, contactName, podcastName, pkg, requestedStart } = args
  const priceLabel = args.priceLabel ?? pkg.price
  const start = requestedStart
    ? new Date(`${requestedStart}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    : null
  const monthly = pkg.billing === 'monthly'

  const text = [
    `Hi ${contactName || 'there'},`,
    '',
    `Thank you for booking ${pkg.name} (${priceLabel}) for ${podcastName}. Your payment has gone through, and Stripe will email your receipt separately.`,
    '',
    'What happens next:',
    `1. We check ${podcastName} meets our listing guidelines and, if it isn’t listed yet, add it to the directory.`,
    `2. We reply by email to confirm your start date${start ? ` (you asked for ${start})` : ''} and anything we need from you, such as artwork or a short description.`,
    '3. Nothing goes live until we have confirmed the dates with you.',
    '',
    'Every promoted placement is labelled as promoted. Paying for promotion never affects our reviews, ratings or editorial recommendations.',
    'If we can’t run your promotion, we will refund you in full.',
    ...(monthly ? ['', 'Featured Podcast renews monthly. To cancel, just reply to this email and we will stop it before the next payment.'] : []),
    '',
    `Questions? Reply to this email or use ${BASE}${PROMOTE_CONTACT_PATH}.`,
    '',
    'ListenTrueCrime',
  ].join('\n')

  return sendEmail({ to: [to], subject: `Booking confirmed: ${pkg.name} for ${podcastName}`, text })
}
