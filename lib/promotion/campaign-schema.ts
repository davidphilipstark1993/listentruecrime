import { z } from 'zod'
import { CAMPAIGN_PACKAGE_IDS } from './packages'
import { CAMPAIGN_STATUSES, PAYMENT_STATUSES, RENEWAL_CONSENTS } from './campaigns'

// Validation for the admin campaign form. The form always sends every field,
// so create and update share one schema. The cross-field rules mirror the
// CHECK constraints in migration 044, with readable messages.

const text = (max: number) => z.string().trim().max(max).nullable().optional().transform(v => v || null)

const day = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform(v => v || null)
  .refine(v => {
    if (!v) return true
    if (!/^20\d{2}-\d{2}-\d{2}$/.test(v)) return false
    const d = new Date(`${v}T00:00:00Z`)
    return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v) // rejects 31 Feb
  }, 'Enter a valid date')

const ACCEPTED = ['agreed', 'active', 'paused', 'completed']
const RUNNABLE = ['active', 'paused', 'completed']

export const campaignSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter a campaign name').max(200),
    /** Podcast listing: a slug, or the page's full address. */
    podcast: text(300).transform(v => v?.replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop()?.toLowerCase() || null),
    package: z.enum(CAMPAIGN_PACKAGE_IDS),
    status: z.enum(CAMPAIGN_STATUSES),
    starts_on: day,
    ends_on: day,
    accepted_on: day,
    is_trial: z.boolean(),
    agreed_price_pence: z.number().int('Enter a price in pounds and pence').min(0, 'The price cannot be negative').max(10_000_00).nullable(),
    renewal_consent: z.enum(RENEWAL_CONSENTS),
    renewal_consent_on: day,
    payment_status: z.enum(PAYMENT_STATUSES),
    payment_reference: text(200),
    admin_notes: text(5000),
    newsletter_issue_on: day,
  })
  .superRefine((v, ctx) => {
    const fail = (path: string, message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message })
    if (v.starts_on && v.ends_on && v.ends_on < v.starts_on) fail('ends_on', 'The end date must not be before the start date')
    if (ACCEPTED.includes(v.status) && !v.accepted_on) fail('accepted_on', 'Record the date the podcast owner accepted before using this status')
    if (RUNNABLE.includes(v.status)) {
      if (!v.podcast && v.package !== 'site_sponsor') fail('podcast', 'The podcast needs a listing before its campaign can run')
      if (!v.starts_on) fail('starts_on', 'Enter the agreed start date')
      if (!v.ends_on) fail('ends_on', 'Enter the agreed end date')
    }
    if (v.newsletter_issue_on && new Date(`${v.newsletter_issue_on}T00:00:00Z`).getUTCDay() !== 0) fail('newsletter_issue_on', 'The newsletter goes out on Sundays: choose a Sunday')
    if (v.renewal_consent === 'given' && !v.renewal_consent_on) fail('renewal_consent_on', 'Record the date consent was given')
    if ((v.payment_status === 'invoiced' || v.payment_status === 'paid') && !v.payment_reference) {
      fail('payment_reference', 'Enter the invoice or payment reference')
    }
  })

export type CampaignInput = z.infer<typeof campaignSchema>
