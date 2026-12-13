import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { AFFILIATE_MARKETPLACE_VALUES } from '@/lib/affiliates/providers'
import { parseEarningsCsv } from '@/lib/affiliates/earnings'

// POST: import an official Amazon Associates earnings report (CSV
// downloaded from Associates Central) into affiliate_earnings
// (migration 042). Rows upsert on dedupe_key, so re-importing the
// same file updates in place instead of double-counting. These are
// actuals as reported by Amazon — nothing is estimated here.
export async function POST(req: Request) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError

  const form = await req.formData().catch(() => null)
  const file = form?.get('file')
  const marketplace = String(form?.get('marketplace') ?? 'uk')
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'Choose the earnings report CSV downloaded from Associates Central.' }, { status: 400 })
  }
  if (!(AFFILIATE_MARKETPLACE_VALUES as readonly string[]).includes(marketplace)) {
    return NextResponse.json({ error: 'Unknown marketplace.' }, { status: 400 })
  }
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'That file is over 5 MB — export a shorter date range from Associates Central.' }, { status: 400 })
  }

  const parsed = parseEarningsCsv(await file.text(), { marketplace })
  if (parsed.rows.length === 0) {
    return NextResponse.json(
      { error: parsed.errors[0] ?? 'No earnings rows found in that file.', unmappedColumns: parsed.unmappedColumns },
      { status: 400 },
    )
  }

  const admin = createAdminClient()
  const importedAt = new Date().toISOString()
  const { error } = await admin.from('affiliate_earnings').upsert(
    parsed.rows.map(row => ({ ...row, source_filename: file.name, imported_at: importedAt })),
    { onConflict: 'dedupe_key' },
  )
  if (error) {
    // 42P01: table missing — migration 042 not applied yet.
    const message =
      error.code === '42P01'
        ? 'The affiliate_earnings table does not exist yet — apply supabase/migrations/042_affiliate_earnings.sql in the Supabase SQL editor, then import again.'
        : error.message
    return NextResponse.json({ error: message }, { status: 400 })
  }

  return NextResponse.json({
    ok: true,
    imported: parsed.rows.length,
    skippedRows: parsed.skippedRows,
    unmappedColumns: parsed.unmappedColumns,
    warnings: parsed.errors,
  })
}
