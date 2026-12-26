import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { addActivity, patchProspect } from '@/lib/crm/actions'

type Props = { params: Promise<{ id: string }> }

export async function PATCH(req: Request, { params }: Props) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError
  const r = await patchProspect(createAdminClient(), (await params).id, await req.json().catch(() => null), 'admin')
  return NextResponse.json(r.body, { status: r.status })
}

/** Adds a note, call or reply to the prospect's history. */
export async function POST(req: Request, { params }: Props) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError
  const r = await addActivity(createAdminClient(), (await params).id, await req.json().catch(() => null), 'admin')
  return NextResponse.json(r.body, { status: r.status })
}
