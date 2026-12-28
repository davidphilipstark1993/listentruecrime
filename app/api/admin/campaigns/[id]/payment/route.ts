import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { recordPayment } from '@/lib/promotion/ledger'
import { UUID_RE } from '@/lib/promotion/ids'

const schema = z.object({
  amount_pence: z.number().int().min(100).max(1_000_000),
  received_on: z.string().regex(/^20\d{2}-\d{2}-\d{2}$/),
  reference: z.string().trim().min(3, 'Enter the bank reference').max(120),
})

// POST: record a bank transfer that has arrived. Card payments record themselves.
// Counts as collected one-off revenue, never as MRR.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError
  const { id } = await params
  if (!UUID_RE.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Check the amount, date and reference' }, { status: 400 })

  const db = createAdminClient()
  const { data: campaign } = await db.from('promotion_campaigns').select('id, package, status').eq('id', id).maybeSingle()
  if (!campaign) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const { amount_pence, received_on, reference } = parsed.data
  try {
    const isNew = await recordPayment(db, {
      campaign_id: id, external_id: `manual:${id}:${reference.toLowerCase()}`, source: 'manual', kind: 'payment', billing: 'one_off', product: campaign.package,
      amount_pence, currency: 'gbp', occurred_at: `${received_on}T12:00:00Z`, livemode: false, note: `Bank transfer, ${reference}`,
    })
    if (!isNew) return NextResponse.json({ error: 'A payment with that reference is already recorded' }, { status: 409 })
    const { error } = await db.from('promotion_campaigns').update({
      payment_status: 'paid', payment_reference: reference, ...(['draft', 'offer_sent'].includes(campaign.status) ? { status: 'booked' } : {}),
    }).eq('id', id)
    if (error) throw new Error(error.message)
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Could not save' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
