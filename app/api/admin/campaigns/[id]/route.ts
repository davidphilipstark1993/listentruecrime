import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { campaignConflict, parseCampaign } from '@/lib/promotion/save-campaign'
import { reopenSponsoredIssues } from '@/lib/promotion/newsletter-sponsor'
import { UUID_RE } from '@/lib/promotion/ids'

interface Props { params: Promise<{ id: string }> }

// PATCH: save the whole campaign form. The enquiry link is fixed at creation.
// There is no DELETE: a campaign that falls through is marked cancelled.
export async function PATCH(req: Request, { params }: Props) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError

  const { id } = await params
  if (!UUID_RE.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const admin = createAdminClient()
  const { data: before } = await admin.from('promotion_campaigns').select('id').eq('id', id).maybeSingle()
  if (!before) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { error: invalid, columns } = await parseCampaign(admin, await req.json().catch(() => null))
  if (invalid) return invalid

  try {
    const conflict = await campaignConflict(admin, id, columns)
    if (conflict) return conflict

    const { error } = await admin.from('promotion_campaigns').update(columns).eq('id', id)
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    const { data: ads } = await admin.from('ads').select('id').eq('campaign_id', id)
    await reopenSponsoredIssues(admin, (ads ?? []).map(a => a.id))
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Could not save' }, { status: 500 })
  } finally {
    revalidatePath('/', 'layout') // pausing or cancelling takes effect on cached pages at once
  }
  return NextResponse.json({ ok: true, id })
}
