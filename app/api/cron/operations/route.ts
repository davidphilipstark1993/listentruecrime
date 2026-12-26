import { timingSafeEqual } from 'crypto'
import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { runDaily } from '@/lib/ops/daily'
import { getStripe, stripeConfigured } from '@/lib/shop/stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { sanitizeEnv } from '@/lib/utils'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

// Called daily by .github/workflows/daily-operations.yml with the same shared
// secret as the shop's cron. The caller's log is public, so the reply is only
// "ok or not"; details go to the server log.
export async function POST(req: Request) {
  const secret = process.env.SHOP_CRON_SECRET ? sanitizeEnv(process.env.SHOP_CRON_SECRET) : ''
  const given = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const ok = secret.length >= 16 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret))
  if (!ok) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const result = await runDaily(createAdminClient(), stripeConfigured() ? getStripe() : null)
  console.log('Daily operations:', JSON.stringify(result.steps))
  revalidatePath('/', 'layout')
  return NextResponse.json({ ok: result.ok }, { status: result.ok ? 200 : 500 })
}
