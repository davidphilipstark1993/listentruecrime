import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { createProspect } from '@/lib/crm/actions'

export async function POST(req: Request) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError
  const r = await createProspect(createAdminClient(), await req.json().catch(() => null), 'admin')
  return NextResponse.json(r.body, { status: r.status })
}
