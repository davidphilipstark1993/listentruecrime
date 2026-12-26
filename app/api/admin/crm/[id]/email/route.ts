import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { emailProspect } from '@/lib/crm/actions'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError
  const r = await emailProspect(createAdminClient(), (await params).id, await req.json().catch(() => null), 'admin')
  return NextResponse.json(r.body, { status: r.status })
}
