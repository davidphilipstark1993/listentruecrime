import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { audit, hashToken, newToken, SCOPE_KEYS } from '@/lib/ops/tokens'
import { UUID_RE } from '@/lib/promotion/ids'

const schema = z.object({
  name: z.string().trim().min(1, 'Name the token').max(80),
  scopes: z.array(z.enum(SCOPE_KEYS)).min(1, 'Choose at least one permission'),
  days: z.number().int().min(1).max(180),
})

/** Creates a token. This reply is the only time it is ever shown. */
export async function POST(req: Request) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 })
  const db = createAdminClient()
  const token = newToken()
  const { name, scopes, days } = parsed.data
  const { error } = await db.from('ops_tokens').insert({ name, scopes, token_hash: hashToken(token), expires_at: new Date(Date.now() + days * 86_400_000).toISOString() })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  await audit(db, 'admin', 'token.created', name, { scopes, days })
  return NextResponse.json({ token }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function DELETE(req: Request) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError
  const id = new URL(req.url).searchParams.get('id') ?? ''
  if (!UUID_RE.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const db = createAdminClient()
  const { error } = await db.from('ops_tokens').update({ revoked_at: new Date().toISOString() }).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  await audit(db, 'admin', 'token.revoked', id)
  return NextResponse.json({ ok: true })
}
