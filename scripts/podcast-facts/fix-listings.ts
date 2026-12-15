// Applies the December 2026 listing corrections and removes covers that belong to another show.
//
//   npx tsx scripts/podcast-facts/fix-listings.ts            show what would change
//   npx tsx scripts/podcast-facts/fix-listings.ts --apply    change it, after saving the old values
//   npx tsx scripts/podcast-facts/fix-listings.ts --undo backups/<file>.json
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { createAdminClient } from '@/lib/supabase/admin'
import corrections from '@/content/podcasts/corrections-2026-12.json'
import wrongCovers from '@/content/podcasts/wrong-covers-2026-12.json'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')
type Change = { slug: string; set: Record<string, unknown> }

async function main() {
  const db = createAdminClient()
  const undo = process.argv.indexOf('--undo')
  if (undo > 0) {
    for (const c of JSON.parse(readFileSync(process.argv[undo + 1], 'utf8')) as Change[]) {
      const { error } = await db.from('podcasts').update(c.set).eq('slug', c.slug)
      if (error) throw new Error(`${c.slug}: ${error.message}`)
    }
    return console.log('Restored.')
  }
  const changes = new Map<string, Record<string, unknown>>()
  for (const c of corrections as Change[]) changes.set(c.slug, { ...c.set })
  for (const slug of wrongCovers as string[])
    changes.set(slug, { ...changes.get(slug), image_url: null, artwork_status: 'needs_review', artwork_original_url: null, artwork_source: null, artwork_candidate: null, artwork_manual_override: true })

  const before: Change[] = []
  for (const [slug, set] of Array.from(changes)) {
    const { data, error } = await db.from('podcasts').select(Object.keys(set).join(', ')).eq('slug', slug).single()
    if (error) throw new Error(`${slug}: ${error.message}`)
    before.push({ slug, set: data as unknown as Record<string, unknown> })
  }
  console.log(`${changes.size} listings (${corrections.length} corrected, ${wrongCovers.length} covers removed).`)
  if (!process.argv.includes('--apply')) return console.log('Dry run. Add --apply to write.')
  mkdirSync('backups', { recursive: true })
  const file = `backups/podcast-listings-${new Date().toISOString().slice(0, 19).replace(/:/g, '')}.json`
  writeFileSync(file, JSON.stringify(before, null, 1))
  for (const [slug, set] of Array.from(changes)) {
    const { error } = await db.from('podcasts').update(set).eq('slug', slug)
    if (error) throw new Error(`${slug}: ${error.message} (old values: ${file})`)
  }
  console.log(`Done. Old values: ${file}`)
}
main().catch(e => { console.error(e.message); process.exit(1) })
