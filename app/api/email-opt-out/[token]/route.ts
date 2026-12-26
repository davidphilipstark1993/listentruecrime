import { NextResponse } from 'next/server'
import { optOut } from '@/lib/crm/prospects'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

// One-click opt-out (RFC 8058) and the button on /email-opt-out/<token>. POST
// only, so link scanners that open every address can't opt people out by accident.
export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const ok = await optOut(createAdminClient(), (await params).token)
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'That link isn’t valid.' }, { status: 404 })
  } catch (err) {
    console.error('Opt-out failed:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'That didn’t work. Email info@listentruecrime.com and we’ll do it for you.' }, { status: 500 })
  }
}
