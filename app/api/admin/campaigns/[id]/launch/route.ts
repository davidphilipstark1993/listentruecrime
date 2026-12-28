import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { launchCampaign } from '@/lib/promotion/launch'
import { UUID_RE } from '@/lib/promotion/ids'

export const maxDuration = 60

// POST: start a paid campaign and tell the advertiser. See lib/promotion/launch.ts.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError
  const { id } = await params
  if (!UUID_RE.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const result = await launchCampaign(createAdminClient(), id)
  revalidatePath('/', 'layout')
  return result.ok ? NextResponse.json(result) : NextResponse.json({ error: result.error }, { status: 409 })
}
