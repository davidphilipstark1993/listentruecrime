import type { SupabaseClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { UUID_RE } from '@/lib/promotion/ids'
import { basisProblem, logActivity, prospectPatchSchema, prospectSchema, salesEmailSchema, sendSalesEmail, updateProspect, type Prospect } from './prospects'

// What the admin screens and Grok's API both do to a prospect, so the rules are
// the same whoever is asking.

export interface Reply { status: number; body: Record<string, unknown> }
const bad = (error: string, status = 400, extra = {}): Reply => ({ status, body: { error, ...extra } })
const invalid = (e: z.ZodError): Reply => bad(e.issues[0]?.message ?? 'Check the details', 400, { fieldErrors: e.flatten().fieldErrors })

export async function getProspect(db: SupabaseClient, id: string): Promise<Prospect | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await db.from('sales_prospects').select('*').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return data as Prospect | null
}

export async function createProspect(db: SupabaseClient, body: unknown, actor: string): Promise<Reply> {
  const parsed = prospectSchema.safeParse(body)
  if (!parsed.success) return invalid(parsed.error)
  const problem = basisProblem(parsed.data)
  if (problem) return bad(problem)
  const { data, error } = await db.from('sales_prospects').insert(parsed.data).select('id').single()
  if (error?.code === '23505') return bad('A prospect with that email address already exists', 409)
  if (error || !data) return bad(error?.message ?? 'Could not save', 500)
  await logActivity(db, data.id, 'note', `Added. Source: ${parsed.data.contact_source}`, actor)
  return { status: 201, body: { ok: true, id: data.id } }
}

export async function patchProspect(db: SupabaseClient, id: string, body: unknown, actor: string): Promise<Reply> {
  const parsed = prospectPatchSchema.safeParse(body)
  if (!parsed.success) return invalid(parsed.error)
  // Defaults belong to new records only: change nothing that wasn't sent
  const sent = Object.fromEntries(Object.entries(parsed.data).filter(([k]) => body !== null && typeof body === 'object' && k in body))
  if (!Object.keys(sent).length) return bad('Nothing to change')
  const before = await getProspect(db, id)
  if (!before) return bad('Not found', 404)
  const problem = await updateProspect(db, before, sent, actor)
  return problem ? bad(problem) : { status: 200, body: { ok: true } }
}

const activitySchema = z.object({ type: z.enum(['note', 'email_received', 'call', 'message']), summary: z.string().trim().min(1, 'Write a summary').max(5000) })

export async function addActivity(db: SupabaseClient, id: string, body: unknown, actor: string): Promise<Reply> {
  const parsed = activitySchema.safeParse(body)
  if (!parsed.success) return invalid(parsed.error)
  const p = await getProspect(db, id)
  if (!p) return bad('Not found', 404)
  await logActivity(db, id, parsed.data.type, parsed.data.summary, actor)
  if (parsed.data.type === 'email_received' && ['new', 'qualified', 'contacted'].includes(p.stage)) await updateProspect(db, p, { stage: 'replied' }, actor)
  return { status: 201, body: { ok: true } }
}

export async function emailProspect(db: SupabaseClient, id: string, body: unknown, actor: string): Promise<Reply> {
  const parsed = salesEmailSchema.safeParse(body)
  if (!parsed.success) return invalid(parsed.error)
  const p = await getProspect(db, id)
  if (!p) return bad('Not found', 404)
  const r = await sendSalesEmail(db, p, parsed.data, actor)
  return r.ok ? { status: 200, body: { ok: true } } : bad(r.error, 409)
}
