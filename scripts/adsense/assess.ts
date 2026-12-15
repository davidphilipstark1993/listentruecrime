// Assesses every page for Google ads and records the result in ad_eligibility.
//
//   npx tsx scripts/adsense/assess.ts            report only
//   npx tsx scripts/adsense/assess.ts --apply    write the results
//
// Admin overrides are never touched. See ADSENSE_COMPLIANCE.md.
import { existsSync } from 'fs'
import { createAdminClient } from '@/lib/supabase/admin'
import { getInventory, readAll } from '@/lib/adsense/inventory'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')

async function main() {
  const apply = process.argv.includes('--apply')
  const pages = await getInventory()
  const tally: Record<string, number> = {}
  const reasons: Record<string, number> = {}
  for (const p of pages) {
    const k = `${p.pageType}: ${p.assessment.status}`
    tally[k] = (tally[k] ?? 0) + 1
    if (p.assessment.status !== 'eligible') for (const r of p.assessment.reasons) {
      const key = r.replace(/\d+/g, 'n'); reasons[key] = (reasons[key] ?? 0) + 1
    }
  }
  console.table(tally)
  console.table(reasons)
  if (process.argv.includes('--list')) {
    for (const p of pages) console.log([p.assessment.status, p.path, p.assessment.words, p.assessment.reasons.join('; ')].join('\t'))
  }
  if (!apply) return console.log(`${pages.length} pages assessed. Nothing written (add --apply).`)

  const db = createAdminClient()
  const assessed_at = new Date().toISOString()
  const rows = pages.map(p => ({
    path: p.path, page_type: p.pageType, title: p.title, status: p.assessment.status, reasons: p.assessment.reasons,
    content_hash: p.hash, word_count: p.assessment.words, assessed_at,
  }))
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await db.from('ad_eligibility').upsert(rows.slice(i, i + 200), { onConflict: 'path' })
    if (error) throw new Error(error.message)
  }
  // Pages that no longer exist: drop the record unless a person made a decision about it.
  const live = new Set(rows.map(r => r.path))
  const stale = (await readAll<{ path: string; override_status: string | null }>('ad_eligibility', 'path, override_status'))
    .filter(r => !live.has(r.path) && !r.override_status).map(r => r.path)
  for (let i = 0; i < stale.length; i += 100) await db.from('ad_eligibility').delete().in('path', stale.slice(i, i + 100))
  console.log(`${rows.length} written, ${stale.length} removed.`)
}

main().catch(e => { console.error(e); process.exit(1) })
