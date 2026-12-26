import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { AD_PLACEMENTS } from '@/lib/ads/placements'
import { addActivity, createProspect, emailProspect, patchProspect, type Reply } from '@/lib/crm/actions'
import { STAGES } from '@/lib/crm/prospects'
import { getOrCreateThisWeeksNewsletter, recomputeNewsletterStatus } from '@/lib/newsletter/week'
import { UUID_RE } from '@/lib/promotion/ids'
import { loadPlacedAds, slotAvailability } from '@/lib/promotion/inventory'
import { launchCampaign } from '@/lib/promotion/launch'
import { loadRevenue } from '@/lib/promotion/revenue'
import { slugify } from '@/lib/utils'
import type { Scope } from './tokens'
import { buildWeeklyReport, operationalProblems, weeklyReportText } from './weekly-report'

// The whole list of things a token can do. Anything not here, it can't: no
// payments or refunds, no deleting, no publishing, no subscriber addresses, no
// newsletter sending, no settings.

interface Ctx { db: SupabaseClient; id: string; body: unknown; actor: string; query: URLSearchParams }
export interface Operation { method: 'GET' | 'POST' | 'PATCH'; path: string; scope: Scope; about: string; changesSite?: boolean; run: (c: Ctx) => Promise<Reply> }

const ok = (body: Record<string, unknown>, status = 200): Reply => ({ status, body })
const bad = (error: string, status = 400): Reply => ({ status, body: { error } })
const url = z.string().trim().url().max(500).refine(v => /^https:\/\//i.test(v), 'Use an https address')
const text = (max: number) => z.string().trim().max(max)

const podcastDraft = z.object({
  title: text(200).min(1), description: text(5000).min(40), short_description: text(300).optional(), website_url: url.optional(), image_url: url.optional(),
  host_name: text(200).optional(), country: text(80).optional(), platform_urls: z.record(url).optional(),
}).strict()

const newsletterPick = z.object({
  podcast_name: text(200).min(1), description: text(2000).min(20), recommendation: text(2000).optional(), podcast_url: url.optional(), website_url: url.optional(),
  artwork_url: url.optional(), hosts: text(300).optional(), notes: text(2000).optional(),
}).strict()

const reason = (e: z.ZodError) => bad(`${e.issues[0]?.path.join('.') || 'body'}: ${e.issues[0]?.message}`)

export const OPERATIONS: Operation[] = [
  { method: 'GET', path: 'summary', scope: 'reports:read', about: 'MRR, collected revenue, pipeline, inventory and anything that needs attention', run: async ({ db }) => {
    const revenue = await loadRevenue(db)
    return ok({ revenue, problems: await operationalProblems(db, new Date(), revenue) })
  } },
  { method: 'GET', path: 'weekly-report', scope: 'reports:read', about: 'The weekly report for the last seven full days', run: async ({ db }) => {
    const report = await buildWeeklyReport(db)
    return ok({ report, text: weeklyReportText(report) })
  } },
  { method: 'GET', path: 'inventory', scope: 'reports:read', about: 'Places free in each promoted slot on ?day=YYYY-MM-DD, and Sundays already booked', run: async ({ db, query }) => {
    const day = query.get('day') ?? new Date().toISOString().slice(0, 10)
    if (!/^20\d{2}-\d{2}-\d{2}$/.test(day)) return bad('day must be YYYY-MM-DD')
    const { data, error } = await db.from('promotion_campaigns').select('newsletter_issue_on').gte('newsletter_issue_on', day).neq('status', 'cancelled')
    if (error) throw new Error(error.message)
    return ok({ day, slots: slotAvailability(await loadPlacedAds(db), day, AD_PLACEMENTS), newsletterSundaysBooked: (data ?? []).map(r => r.newsletter_issue_on) })
  } },
  { method: 'GET', path: 'campaigns', scope: 'reports:read', about: 'Campaigns, without contact details', run: async ({ db }) => {
    const { data, error } = await db.from('promotion_campaigns').select('id, name, package, status, payment_status, agreed_price_pence, starts_on, ends_on, requested_start_on, newsletter_issue_on, cancel_at_period_end').order('created_at', { ascending: false }).limit(200)
    if (error) throw new Error(error.message)
    return ok({ campaigns: data })
  } },
  { method: 'POST', path: 'campaigns/:id/launch', scope: 'campaigns:launch', about: 'Start a paid campaign once you have checked the podcast suits the site. Emails the advertiser', changesSite: true, run: async ({ db, id }) => {
    const r = await launchCampaign(db, id)
    return r.ok ? ok({ ...r }) : bad(r.error, 409)
  } },
  { method: 'GET', path: 'prospects', scope: 'sales:write', about: 'Prospects; ?stage= and ?due=1 narrow the list', run: async ({ db, query }) => {
    let q = db.from('sales_prospects').select('id, name, business_type, website, country, contact_name, contact_email, contact_source, proposed_package, estimated_value_pence, stage, next_follow_up_on, contact_basis, contact_basis_note, notes, updated_at').order('next_follow_up_on', { ascending: true, nullsFirst: false }).limit(200)
    const stage = query.get('stage')
    if (stage && !(STAGES as readonly string[]).includes(stage)) return bad(`stage must be one of ${STAGES.join(', ')}`)
    if (stage) q = q.eq('stage', stage)
    if (query.get('due')) q = q.lte('next_follow_up_on', new Date().toISOString().slice(0, 10)).not('stage', 'in', '(won,lost)')
    const { data, error } = await q
    if (error) throw new Error(error.message)
    return ok({ prospects: data })
  } },
  { method: 'POST', path: 'prospects', scope: 'sales:write', about: 'Add a prospect', run: ({ db, body, actor }) => createProspect(db, body, actor) },
  { method: 'PATCH', path: 'prospects/:id', scope: 'sales:write', about: 'Change a prospect', run: ({ db, id, body, actor }) => patchProspect(db, id, body, actor) },
  { method: 'GET', path: 'prospects/:id/history', scope: 'sales:write', about: 'Everything logged for a prospect', run: async ({ db, id }) => {
    const { data, error } = await db.from('sales_activities').select('created_at, type, summary, actor').eq('prospect_id', id).order('created_at', { ascending: false }).limit(100)
    if (error) throw new Error(error.message)
    return ok({ history: data })
  } },
  { method: 'POST', path: 'prospects/:id/history', scope: 'sales:write', about: 'Log a note, call, message or a reply received', run: ({ db, id, body, actor }) => addActivity(db, id, body, actor) },
  { method: 'POST', path: 'prospects/:id/email', scope: 'sales:send', about: 'Send one email {subject, body}. Refused without a recorded lawful basis, after an opt-out, too soon, or over the daily limit', run: ({ db, id, body, actor }) => emailProspect(db, id, body, actor) },
  { method: 'POST', path: 'podcasts', scope: 'content:draft', about: 'Add a podcast as an unpublished draft', run: async ({ db, body }) => {
    const parsed = podcastDraft.safeParse(body)
    if (!parsed.success) return reason(parsed.error)
    const slug = slugify(parsed.data.title)
    const { data: existing, error: lookup } = await db.from('podcasts').select('id').eq('slug', slug).maybeSingle()
    if (lookup) throw new Error(lookup.message)
    if (existing) return bad('A podcast with that name is already in the directory', 409)
    const { platform_urls = {}, ...fields } = parsed.data
    const { data, error } = await db.from('podcasts').insert({ ...fields, slug, platform_urls, platforms: Object.keys(platform_urls), is_published: false, is_featured: false }).select('id').single()
    if (error || !data) return bad(error?.message ?? 'Could not save')
    return ok({ id: data.id, slug, review: `/admin/podcasts/${data.id}` }, 201)
  } },
  { method: 'GET', path: 'newsletter', scope: 'content:draft', about: 'This Sunday’s issue and its picks', run: async ({ db }) => {
    const issue = await getOrCreateThisWeeksNewsletter(db)
    const { data, error } = await db.from('newsletter_submissions').select('id, podcast_name, status, description, recommendation').eq('newsletter_id', issue.id)
    if (error) throw new Error(error.message)
    return ok({ issue: { issue_number: issue.issue_number, publication_date: issue.publication_date, status: issue.status }, picks: data })
  } },
  { method: 'POST', path: 'newsletter/picks', scope: 'content:draft', about: 'Suggest a pick for this Sunday. It stays a draft until approved in Admin', run: async ({ db, body }) => {
    const parsed = newsletterPick.safeParse(body)
    if (!parsed.success) return reason(parsed.error)
    const issue = await getOrCreateThisWeeksNewsletter(db)
    // An approved issue is ready to send: adding to it would silently un-approve it
    if (issue.status === 'approved') return bad('This Sunday’s issue is already approved', 409)
    const normalized_name = slugify(parsed.data.podcast_name)
    const { data: same } = await db.from('newsletter_submissions').select('id').eq('newsletter_id', issue.id).eq('normalized_name', normalized_name).maybeSingle()
    if (same) return bad('That podcast is already in this issue', 409)
    const { data, error } = await db.from('newsletter_submissions').insert({ ...parsed.data, newsletter_id: issue.id, normalized_name, status: 'draft' }).select('id').single()
    if (error || !data) return bad(error?.message ?? 'Could not save')
    await recomputeNewsletterStatus(db, issue.id)
    return ok({ id: data.id }, 201)
  } },
]

export function matchOperation(method: string, path: string): { op: Operation; id?: string } | null {
  const parts = path.split('/')
  for (const op of OPERATIONS) {
    const want = op.path.split('/')
    if (op.method !== method || want.length !== parts.length) continue
    const at = want.indexOf(':id')
    if (want.every((w, i) => i === at || w === parts[i]) && (at === -1 || UUID_RE.test(parts[at]))) return { op, id: at === -1 ? undefined : parts[at] }
  }
  return null
}
