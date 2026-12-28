import { BASE } from '@/lib/seo/config'
import { PROMOTE_CONTACT_PATH } from '@/lib/promotion/packages'
import { sendEmail } from './promotion-enquiry'

// Emails to paying advertisers. Transactional, so they never use the newsletter
// unsubscribe group. Same SendGrid-then-Resend sender as the enquiry emails.

const longDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const hello = (name: string | null) => `Hi ${name?.trim().split(/\s+/)[0] || 'there'},`
const SIGN_OFF = ['', `Questions? Reply to this email or use ${BASE}${PROMOTE_CONTACT_PATH}.`, '', 'ListenTrueCrime']

export async function sendPromotionBookingConfirmation(args: {
  to: string
  contactName: string | null
  podcastName: string
  packageName: string
  priceLabel: string
  monthly: boolean
  requestedStart: string | null
  /** The advertiser's private page: report, billing and cancellation. */
  manageUrl: string
}): Promise<boolean> {
  const { to, podcastName, packageName, priceLabel, monthly, requestedStart, manageUrl } = args
  const text = [
    hello(args.contactName),
    '',
    `Thank you for booking ${packageName} (${priceLabel}) for ${podcastName}. Your payment has gone through.`,
    '',
    'What happens next:',
    `1. We check ${podcastName} is a good fit and, for a podcast that isn’t listed yet, add it to the directory.`,
    `2. We email you when your promotion is live${requestedStart ? ` (you asked for ${longDate(requestedStart)})` : ''}, or sooner if we need artwork or wording from you.`,
    monthly ? '3. Your paid month starts on the day the promotion goes live, not the day you paid.' : '3. Nothing goes live until we have checked it.',
    '',
    `Your private page, with results${monthly ? ', billing and cancellation' : ''}:`,
    manageUrl,
    'Anyone with that link can see it, so please keep it to yourself.',
    '',
    'Every promoted placement is labelled as an ad. Paying for promotion never affects our reviews, ratings or recommendations.',
    'If we can’t run your promotion, we will refund you in full.',
    ...(monthly ? ['', `${packageName} renews monthly until you cancel. You can cancel at any time from your private page, and it keeps running for the time you have paid for.`] : []),
    ...SIGN_OFF,
  ].join('\n')
  return sendEmail({ to: [to], subject: `Booking confirmed: ${packageName} for ${podcastName}`, text })
}

export async function sendPromotionLive(args: { to: string; contactName: string | null; podcastName: string; startsOn: string; endsOn: string; renews: boolean; issueOn: string | null; placements: string[]; manageUrl: string }): Promise<boolean> {
  const text = [
    hello(args.contactName),
    '',
    `Your promotion for ${args.podcastName} is set up. It runs from ${longDate(args.startsOn)} to ${longDate(args.endsOn)}${args.renews ? ', and then month by month until you cancel' : ''}.`,
    ...(args.issueOn ? [`Your newsletter placement is booked for the issue of ${longDate(args.issueOn)}.`] : []),
    '',
    'Where it appears, always labelled as an ad:',
    ...args.placements.map(p => `- ${p}`),
    '',
    'Website slots are shared fairly between promoted podcasts, so you will not see yours on every visit.',
    '',
    'Follow the results here, updated through the day:',
    args.manageUrl,
    ...SIGN_OFF,
  ].join('\n')
  return sendEmail({ to: [args.to], subject: `Your promotion is set up: ${args.podcastName}`, text })
}

export async function sendPromotionPaymentFailed(args: { to: string; contactName: string | null; podcastName: string; amount: string; manageUrl: string }): Promise<boolean> {
  const text = [
    hello(args.contactName),
    '',
    `We couldn’t collect your ${args.amount} renewal for ${args.podcastName}. This is usually an expired card or a bank check.`,
    '',
    'You can update your card from your private page. We will try again automatically:',
    args.manageUrl,
    '',
    'Your promotion carries on for the time you have already paid for. If you meant to stop, you don’t need to do anything.',
    ...SIGN_OFF,
  ].join('\n')
  return sendEmail({ to: [args.to], subject: `Payment problem: your promotion for ${args.podcastName}`, text })
}

export async function sendPromotionCancelled(args: { to: string; contactName: string | null; podcastName: string; lastDay: string | null }): Promise<boolean> {
  const text = [
    hello(args.contactName),
    '',
    `Your monthly promotion for ${args.podcastName} has been cancelled and you won’t be charged again.`,
    ...(args.lastDay ? ['', `It keeps running until ${args.lastDay}, which you have already paid for.`] : []),
    '',
    'Your directory listing is free and is not affected.',
    ...SIGN_OFF,
  ].join('\n')
  return sendEmail({ to: [args.to], subject: `Cancelled: your promotion for ${args.podcastName}`, text })
}
