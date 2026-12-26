import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { parseCampaign } from '@/lib/promotion/save-campaign'
import { UUID_RE } from '@/lib/promotion/ids'

// POST: create a campaign record from an existing enquiry. Sends no email,
// raises no invoice and takes no payment: it only stores what was agreed.
export async function POST(req: Request) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError

  const body = await req.json().catch(() => null)
  const enquiryId = body?.enquiry_id
  if (typeof enquiryId !== 'string' || !UUID_RE.test(enquiryId)) return NextResponse.json({ error: 'Start the campaign from an enquiry' }, { status: 400 })

  const admin = createAdminClient()
  const { data: enquiry } = await admin.from('podcast_promotion_enquiries').select('id').eq('id', enquiryId).maybeSingle()
  if (!enquiry) return NextResponse.json({ error: 'That enquiry no longer exists' }, { status: 400 })

  const { error: invalid, columns } = await parseCampaign(admin, body)
  if (invalid) return invalid

  const { data, error } = await admin.from('promotion_campaigns').insert({ ...columns, enquiry_id: enquiryId }).select('id').single()
  if (error || !data) return NextResponse.json({ error: error?.message ?? 'Could not save' }, { status: 400 })
  await admin.from('sales_prospects').update({ campaign_id: data.id, ...(columns.status === 'offer_sent' ? { stage: 'proposal' } : {}) }).eq('enquiry_id', enquiryId)
  return NextResponse.json({ ok: true, id: data.id })
}
