import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { audit, authenticate } from '@/lib/ops/tokens'
import { matchOperation, OPERATIONS } from '@/lib/ops/operations'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

// Grok's API. Every request: valid token, a listed operation, the scope for it,
// and an audit entry before anything changes. See GROK_OPERATIONS.md.

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

async function handle(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const db = createAdminClient()
  const caller = await authenticate(db, req.headers.get('authorization'))
  if (!caller) return json({ error: 'Unauthorized' }, 401)
  const path = (await params).path.join('/')
  const match = matchOperation(req.method, path)
  if (!match) return json({ error: 'No such operation', operations: OPERATIONS.map(o => `${o.method} /api/ops/${o.path} (${o.scope})`) }, 404)
  const { op, id } = match
  const actor = `ops:${caller.name}`
  try {
    if (!caller.scopes.includes(op.scope)) {
      await audit(db, actor, 'denied', path, { needed: op.scope })
      return json({ error: `This token doesn't have ${op.scope}` }, 403)
    }
    const body = req.method === 'GET' ? null : await req.json().catch(() => null)
    if (req.method !== 'GET') await audit(db, actor, `${op.method} ${op.path}`, id ?? null, body && typeof body === 'object' ? { fields: Object.keys(body).slice(0, 40) } : {})
    const result = await op.run({ db, id: id ?? '', body, actor, query: new URL(req.url).searchParams })
    if (op.changesSite && result.status < 300) revalidatePath('/', 'layout')
    return json(result.body, result.status)
  } catch (err) {
    console.error(`Ops API ${req.method} ${path} failed:`, err instanceof Error ? err.message : err)
    return json({ error: 'That failed on our side. Nothing further was done.' }, 500)
  }
}

export { handle as GET, handle as POST, handle as PATCH }
