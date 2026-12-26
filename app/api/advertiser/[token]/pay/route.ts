import { NextResponse } from 'next/server'
import { campaignByToken, startOfferPayment } from '@/lib/promotion/portal'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const db = createAdminClient()
    const campaign = await campaignByToken(db, (await params).token)
    if (!campaign) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const result = await startOfferPayment(db, campaign)
    return result.ok ? NextResponse.json({ url: result.url }) : NextResponse.json({ error: result.error }, { status: result.status })
  } catch (err) {
    console.error('Offer payment could not start:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'We could not open the payment page. Nothing has been charged. Please try again.' }, { status: 502 })
  }
}
