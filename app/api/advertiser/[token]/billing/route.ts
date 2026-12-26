import { NextResponse } from 'next/server'
import { billingPortalUrl, campaignByToken } from '@/lib/promotion/portal'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const campaign = await campaignByToken(createAdminClient(), (await params).token)
    if (!campaign) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const url = await billingPortalUrl(campaign)
    return url ? NextResponse.json({ url }) : NextResponse.json({ error: 'This campaign has no subscription to manage.' }, { status: 409 })
  } catch (err) {
    console.error('Billing portal could not open:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Billing could not be opened. Email info@listentruecrime.com and we’ll make the change for you.' }, { status: 502 })
  }
}
