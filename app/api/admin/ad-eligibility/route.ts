import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { getInventory } from '@/lib/adsense/inventory'
import { isNeverAdsPath } from '@/lib/adsense/routes'
import { AD_STATUSES } from '@/lib/adsense/types'

const Body = z.object({
  path: z.string().startsWith('/').max(300),
  action: z.enum(['override', 'clear', 'assess']),
  status: z.enum(AD_STATUSES).optional(),
  reason: z.string().trim().max(500).optional(),
})

/** Override, clear an override, or re-assess one page. */
export async function POST(request: Request) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError
  const parsed = Body.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  const { path, action, status, reason } = parsed.data

  if (action === 'override') {
    if (!status || !reason) return NextResponse.json({ error: 'Choose a status and give a reason' }, { status: 400 })
    if (isNeverAdsPath(path)) return NextResponse.json({ error: 'This type of page can never carry ads' }, { status: 400 })
  }

  const page = (await getInventory()).find(p => p.path === path)
  if (!page) return NextResponse.json({ error: 'Page not found' }, { status: 404 })

  const { data: { user } } = await (await createClient()).auth.getUser()
  const base = { path, page_type: page.pageType, title: page.title }
  const current = {
    status: page.assessment.status, reasons: page.assessment.reasons, content_hash: page.hash,
    word_count: page.assessment.words, assessed_at: new Date().toISOString(),
  }
  const row: Record<string, unknown> =
    action === 'assess' ? { ...base, ...current }
    : action === 'clear' ? { ...base, override_status: null, override_reason: null, override_by: null, override_at: null }
    : { ...base, override_status: status, override_reason: reason, override_by: user?.email ?? null, override_at: new Date().toISOString() }

  const { error } = await createAdminClient().from('ad_eligibility').upsert(row, { onConflict: 'path' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  revalidatePath(path)
  return NextResponse.json({ ok: true })
}
