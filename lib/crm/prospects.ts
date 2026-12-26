import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { BASE } from '@/lib/seo/config'
import { sendEmail } from '@/lib/email/promotion-enquiry'
import { addDays, ukToday } from '@/lib/promotion/campaigns'
import { campaignPackage } from '@/lib/promotion/packages'

// Sales prospects. One email at a time, to people we may lawfully contact, with
// a way to opt out in every message. There is no bulk send, by design.

export const STAGES = ['new', 'qualified', 'contacted', 'replied', 'proposal', 'won', 'lost'] as const
export type Stage = (typeof STAGES)[number]
export const STAGE_LABEL: Record<Stage, string> = { new: 'New', qualified: 'Qualified', contacted: 'Contacted', replied: 'Replied', proposal: 'Proposal sent', won: 'Won', lost: 'Lost' }

export const CONTACT_BASES = ['not_assessed', 'inbound_enquiry', 'consent', 'corporate_address'] as const
export const BASIS_LABEL: Record<(typeof CONTACT_BASES)[number], string> = {
  not_assessed: 'Not checked: don’t email',
  inbound_enquiry: 'They contacted us',
  consent: 'They agreed to be contacted',
  corporate_address: 'Company address (limited company, LLP or similar)',
}

/** Across everyone and everything that sends, per UK day. */
export const DAILY_EMAIL_LIMIT = 15
/** Days between two emails to one prospect who hasn't replied. */
export const MIN_DAYS_BETWEEN = 4
/** Unanswered emails to one prospect before we stop. */
export const MAX_UNANSWERED = 3

const optional = (max: number) => z.string().trim().max(max).nullish().transform(v => v || null)

export const prospectSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(200),
  business_type: z.enum(['podcast', 'network', 'brand', 'publisher', 'agency', 'event', 'other']).default('podcast'),
  website: optional(500).refine(v => !v || /^https?:\/\//i.test(v), 'Start the website with https://'),
  country: optional(80),
  contact_name: optional(120),
  contact_email: z.string().trim().toLowerCase().email('Enter a valid email address').max(254).nullish().or(z.literal('')).transform(v => v || null),
  contact_source: z.string().trim().min(1, 'Say where these details came from').max(300),
  proposed_package: z.enum(['featured', 'newsletter', 'package', 'site_sponsor', 'free_listing', 'not_sure']).default('not_sure'),
  estimated_value_pence: z.number().int().min(0).max(10_000_000).default(0),
  stage: z.enum(STAGES).default('new'),
  next_follow_up_on: z.string().regex(/^20\d{2}-\d{2}-\d{2}$/).nullish().or(z.literal('')).transform(v => v || null),
  contact_basis: z.enum(CONTACT_BASES).default('not_assessed'),
  contact_basis_note: optional(1000),
  notes: optional(5000),
})
export const prospectPatchSchema = prospectSchema.partial()

/** A lawful basis needs a reason on record. */
export function basisProblem(p: { contact_basis?: string; contact_basis_note?: string | null }): string | null {
  return p.contact_basis && p.contact_basis !== 'not_assessed' && !p.contact_basis_note?.trim()
    ? 'Say why we may contact them (for example the company number, or when they agreed)' : null
}

export interface Prospect {
  id: string; name: string; business_type: string; website: string | null; country: string | null; contact_name: string | null; contact_email: string | null
  contact_source: string; proposed_package: string; estimated_value_pence: number; stage: Stage; next_follow_up_on: string | null
  contact_basis: (typeof CONTACT_BASES)[number]; contact_basis_note: string | null; unsubscribe_token: string; enquiry_id: string | null
  campaign_id: string | null; notes: string | null; created_at: string; updated_at: string
}

export async function logActivity(db: SupabaseClient, prospect_id: string, type: string, summary: string, actor: string) {
  const { error } = await db.from('sales_activities').insert({ prospect_id, type, summary: summary.slice(0, 5000), actor })
  if (error) throw new Error(error.message)
}

export async function updateProspect(db: SupabaseClient, before: Prospect, patch: z.infer<typeof prospectPatchSchema>, actor: string): Promise<string | null> {
  const problem = basisProblem({ ...before, ...patch })
  if (problem) return problem
  const { error } = await db.from('sales_prospects').update(patch).eq('id', before.id)
  if (error) return error.code === '23505' ? 'Another prospect already has that email address' : error.message
  if (patch.stage && patch.stage !== before.stage) await logActivity(db, before.id, 'stage_change', `${STAGE_LABEL[before.stage]} to ${STAGE_LABEL[patch.stage]}`, actor)
  return null
}

/**
 * Puts a website enquiry or booking in the CRM. Best effort: a CRM problem must
 * never stop an enquiry or a payment.
 */
export async function prospectFromEnquiry(db: SupabaseClient, e: { id: string; name: string; email: string; podcast_name: string; podcast_website?: string | null; package_interest: string }, now = new Date()): Promise<void> {
  if (e.package_interest === 'free_listing') return
  try {
    const email = e.email.toLowerCase()
    const fields = {
      enquiry_id: e.id, contact_name: e.name, proposed_package: e.package_interest, estimated_value_pence: campaignPackage(e.package_interest)?.minPence ?? 0,
      contact_basis: 'inbound_enquiry', contact_basis_note: 'Contacted us through the website', next_follow_up_on: addDays(ukToday(now), 1),
    }
    // Someone we were already talking to: keep their history
    const { data: known } = await db.from('sales_prospects').select('id').eq('contact_email', email).is('enquiry_id', null).maybeSingle()
    const { error } = known
      ? await db.from('sales_prospects').update({ ...fields, stage: 'replied' }).eq('id', known.id)
      : await db.from('sales_prospects').insert({ ...fields, name: e.podcast_name.slice(0, 200), website: e.podcast_website ?? null, contact_email: email, contact_source: 'Website enquiry form', stage: 'new' })
    if (error) console.error('Enquiry not added to the CRM:', error.message)
  } catch (err) {
    console.error('Enquiry not added to the CRM:', err instanceof Error ? err.message : err)
  }
}

export const optOutLink = (token: string) => `${BASE}/email-opt-out/${token}`

export type EmailResult = { ok: true } | { ok: false; error: string }

/** Every rule a sales email must pass, checked again at the moment of sending. */
export async function emailProblem(db: SupabaseClient, p: Prospect, now = new Date()): Promise<string | null> {
  if (!p.contact_email) return 'There is no email address'
  if (p.contact_basis === 'not_assessed') return 'Record why we may contact them first'
  if (basisProblem(p)) return basisProblem(p)
  if (p.stage === 'lost') return 'This prospect is marked as lost'
  const today = ukToday(now)
  const [suppressed, sentToday, theirs] = await Promise.all([
    db.from('contact_suppressions').select('reason').eq('email', p.contact_email).maybeSingle(),
    db.from('sales_activities').select('id', { count: 'exact', head: true }).eq('type', 'email_sent').gte('created_at', `${today}T00:00:00Z`),
    db.from('sales_activities').select('type, created_at').eq('prospect_id', p.id).in('type', ['email_sent', 'email_received']).order('created_at', { ascending: false }).limit(20),
  ])
  if (suppressed.error || sentToday.error || theirs.error) return 'The opt-out list or history could not be read, so nothing was sent'
  if (suppressed.data) return 'They have opted out of sales email'
  if ((sentToday.count ?? 0) >= DAILY_EMAIL_LIMIT) return `Today’s limit of ${DAILY_EMAIL_LIMIT} sales emails has been reached`
  const history = theirs.data ?? []
  const unanswered = history.findIndex(a => a.type === 'email_received')
  const run = unanswered === -1 ? history : history.slice(0, unanswered)
  if (run.length >= MAX_UNANSWERED) return `They haven’t replied to ${MAX_UNANSWERED} emails, so we stop here`
  if (run[0] && addDays(ukToday(new Date(run[0].created_at)), MIN_DAYS_BETWEEN) > today) return `Wait at least ${MIN_DAYS_BETWEEN} days between emails`
  return null
}

export const salesEmailSchema = z.object({ subject: z.string().trim().min(3).max(150), body: z.string().trim().min(20).max(5000) })

export async function sendSalesEmail(db: SupabaseClient, p: Prospect, email: z.infer<typeof salesEmailSchema>, actor: string, now = new Date()): Promise<EmailResult> {
  const problem = await emailProblem(db, p, now)
  if (problem) return { ok: false, error: problem }
  // Logged first: if the log can't be written the limits can't be kept, so don't send
  const { data: entry, error } = await db.from('sales_activities').insert({ prospect_id: p.id, type: 'email_sent', summary: `${email.subject}\n\n${email.body}`.slice(0, 5000), actor }).select('id').single()
  if (error || !entry) return { ok: false, error: 'The email could not be logged, so it was not sent' }
  const link = optOutLink(p.unsubscribe_token)
  const sent = await sendEmail({
    to: [p.contact_email!], subject: email.subject, replyTo: 'info@listentruecrime.com',
    text: `${email.body}\n\n--\nListen True Crime, ${BASE}, info@listentruecrime.com\nDon’t want to hear from us about this? Opt out: ${link}`,
    headers: { 'List-Unsubscribe': `<${BASE}/api/email-opt-out/${p.unsubscribe_token}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  })
  if (!sent) {
    await db.from('sales_activities').update({ type: 'note', summary: `Email NOT sent (provider error): ${email.subject}` }).eq('id', entry.id)
    return { ok: false, error: 'The email provider did not accept the message' }
  }
  await db.from('sales_prospects').update({
    next_follow_up_on: addDays(ukToday(now), 7), ...(['new', 'qualified'].includes(p.stage) ? { stage: 'contacted' } : {}),
  }).eq('id', p.id)
  return { ok: true }
}

/** Idempotent. The address joins the suppression list, whichever prospect record it came from. */
export async function optOut(db: SupabaseClient, token: string): Promise<boolean> {
  if (!/^[0-9a-f]{48}$/.test(token)) return false
  const { data, error } = await db.from('sales_prospects').select('id, contact_email').eq('unsubscribe_token', token).maybeSingle()
  if (error) throw new Error(error.message)
  if (!data?.contact_email) return false
  const { error: writeError } = await db.from('contact_suppressions').upsert({ email: data.contact_email, reason: 'opted_out', source: 'Link in a sales email' }, { onConflict: 'email' })
  if (writeError) throw new Error(writeError.message)
  return true
}
