import { createHash, randomBytes } from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'

// Access for Grok. A token can do only what its scopes say, expires, and can be
// revoked at once in Admin. We keep a hash, so a database leak reveals no token.

export const SCOPES = {
  'reports:read': 'Read revenue, inventory, pipeline and weekly report figures',
  'sales:write': 'Add and update prospects, and log conversations',
  'sales:send': 'Send one sales email at a time, within the daily limit',
  'campaigns:launch': 'Launch campaigns that have already been paid for',
  'content:draft': 'Add unpublished podcast drafts and newsletter picks for review',
} as const
export type Scope = keyof typeof SCOPES
export const SCOPE_KEYS = Object.keys(SCOPES) as [Scope, ...Scope[]]

const PREFIX = 'ltcops_'
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')
export const newToken = () => `${PREFIX}${randomBytes(32).toString('hex')}`

export interface OpsCaller { id: string; name: string; scopes: string[] }

export async function authenticate(db: SupabaseClient, header: string | null, now = new Date()): Promise<OpsCaller | null> {
  const token = (header ?? '').replace(/^Bearer\s+/i, '')
  if (!new RegExp(`^${PREFIX}[0-9a-f]{64}$`).test(token)) return null
  const { data, error } = await db.from('ops_tokens').select('id, name, scopes, expires_at, revoked_at').eq('token_hash', hashToken(token)).maybeSingle()
  if (error || !data || data.revoked_at || new Date(data.expires_at) <= now) return null
  await db.from('ops_tokens').update({ last_used_at: now.toISOString() }).eq('id', data.id)
  return { id: data.id, name: data.name, scopes: data.scopes }
}

/** Throws when the entry can't be written: an action that can't be audited doesn't happen. */
export async function audit(db: SupabaseClient, actor: string, action: string, target: string | null, detail: Record<string, unknown> = {}) {
  const { error } = await db.from('ops_audit_log').insert({ actor, action, target, detail })
  if (error) throw new Error(`audit log: ${error.message}`)
}
