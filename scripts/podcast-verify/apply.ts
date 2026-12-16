// Applies a podcast verification run (data/verification/podcast-verification-*.json).
//
//   npx tsx scripts/podcast-verify/apply.ts --file data/verification/podcast-verification-2026-12.json          dry run
//   ... --apply      write verification rows, unpublish removed listings, add duplicate redirects
//   ... --undo backups/podcast-verify-<time>.json   put back exactly what --apply changed
//
// Before changing anything --apply writes a backup of every row it will touch. Listings are
// unpublished, never deleted. Duplicates get a 301 to the listing they duplicate (public.redirects,
// editable in Admin > Redirects). Removed listings answer 410 through middleware, from
// data/verification/removed-podcasts.json, which this script also writes.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { createAdminClient } from '@/lib/supabase/admin'
import { readAll } from '@/lib/adsense/inventory'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')
const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined }
const has = (n: string) => process.argv.includes(n)

interface Listing {
  slug: string
  status: 'verified' | 'partially_verified' | 'unable_to_verify' | 'incorrectly_classified' | 'duplicate' | 'invalid'
  media_type: string
  reasons: string
  duplicate_of: string | null
  review_queue: boolean
  removal: 301 | 404 | 410 | null
  evidence: Record<string, unknown>
}
interface Run { checked_on: string; listings: Listing[] }
interface Backup {
  at: string
  file: string
  published: { id: string; slug: string; is_published: boolean }[]
  redirectsAdded: string[]
  verificationBefore: Record<string, unknown>[]
}

const REMOVED_FILE = 'data/verification/removed-podcasts.json'

/** Slugs that answer 410 Gone: listings that are not a real true crime podcast. */
export function removedSlugs(run: Run): string[] {
  return run.listings.filter(l => l.removal === 410).map(l => l.slug).sort()
}

async function undo(path: string) {
  const db = createAdminClient()
  const b: Backup = JSON.parse(readFileSync(path, 'utf8'))
  for (const p of b.published) {
    const { error } = await db.from('podcasts').update({ is_published: p.is_published }).eq('id', p.id)
    if (error) throw new Error(`${p.slug}: ${error.message}`)
  }
  if (b.redirectsAdded.length) {
    const { error } = await db.from('redirects').delete().in('from_path', b.redirectsAdded)
    if (error) throw new Error(`redirects: ${error.message}`)
  }
  const ids = b.published.map(p => p.id)
  for (let i = 0; i < ids.length; i += 200) await db.from('podcast_verification').delete().in('podcast_id', ids.slice(i, i + 200))
  if (b.verificationBefore.length) await db.from('podcast_verification').upsert(b.verificationBefore)
  writeFileSync(REMOVED_FILE, '[]\n')
  console.log(`Restored ${b.published.length} listings and removed ${b.redirectsAdded.length} redirects. ${REMOVED_FILE} emptied: commit and deploy it.`)
}

async function main() {
  const undoFile = arg('--undo')
  if (undoFile) return undo(undoFile)
  const file = arg('--file')
  if (!file) throw new Error('--file is required')
  const run: Run = JSON.parse(readFileSync(file, 'utf8'))

  const rows = await readAll<{ id: string; slug: string; is_published: boolean }>('podcasts', 'id, slug, is_published')
  const bySlug = new Map(rows.map(r => [r.slug, r]))
  const missing = run.listings.filter(l => !bySlug.has(l.slug)).map(l => l.slug)
  if (missing.length) throw new Error(`Unknown slugs: ${missing.join(', ')}`)
  for (const l of run.listings) {
    if (l.status === 'duplicate') {
      const t = l.duplicate_of && bySlug.get(l.duplicate_of)
      if (!t || !t.is_published) throw new Error(`${l.slug}: duplicate target ${l.duplicate_of} is not a published listing`)
      if (run.listings.find(x => x.slug === l.duplicate_of)?.removal) throw new Error(`${l.slug}: duplicate target ${l.duplicate_of} is itself being removed`)
    }
  }

  const remove = run.listings.filter(l => l.removal)
  const count = (k: string) => run.listings.filter(l => l.status === k).length
  console.log(`${run.listings.length} listings: ${['verified', 'partially_verified', 'unable_to_verify', 'incorrectly_classified', 'duplicate', 'invalid'].map(k => `${k} ${count(k)}`).join(', ')}`)
  console.log(`To unpublish: ${remove.length} (410: ${remove.filter(l => l.removal === 410).length}, 404 review queue: ${remove.filter(l => l.removal === 404).length}, 301: ${remove.filter(l => l.removal === 301).length})`)
  if (!has('--apply')) { console.log('Dry run. Add --apply to write.'); return }

  const db = createAdminClient()
  const ids = run.listings.map(l => bySlug.get(l.slug)!.id)
  const before: Record<string, unknown>[] = []
  // Without migration 047 the run still applies; the committed decisions file is the record,
  // and running again once 047 is in fills the table (everything here is idempotent).
  let table = true
  for (let i = 0; i < ids.length && table; i += 200) {
    const { data, error } = await db.from('podcast_verification').select('*').in('podcast_id', ids.slice(i, i + 200))
    if (error) { table = false; console.log('podcast_verification not available (migration 047 not applied): skipping its rows') }
    else before.push(...(data ?? []))
  }
  const { data: existing } = await db.from('redirects').select('from_path')
  const taken = new Set((existing ?? []).map(r => r.from_path))
  const redirects = run.listings
    .filter(l => l.status === 'duplicate' && !taken.has(`/podcasts/${l.slug}`))
    .map(l => ({ from_path: `/podcasts/${l.slug}`, to_path: `/podcasts/${l.duplicate_of}`, note: `Duplicate listing (verification ${run.checked_on})` }))

  const backup: Backup = {
    at: new Date().toISOString(),
    file,
    published: remove.map(l => { const r = bySlug.get(l.slug)!; return { id: r.id, slug: r.slug, is_published: r.is_published } }),
    redirectsAdded: redirects.map(r => r.from_path),
    verificationBefore: before,
  }
  // The backup must also undo the verification rows of listings that stay published.
  backup.published.push(...run.listings.filter(l => !l.removal).map(l => { const r = bySlug.get(l.slug)!; return { id: r.id, slug: r.slug, is_published: r.is_published } }))
  mkdirSync('backups', { recursive: true })
  const backupPath = `backups/podcast-verify-${backup.at.replace(/[:.]/g, '')}.json`
  writeFileSync(backupPath, JSON.stringify(backup, null, 1))
  console.log(`Backup: ${backupPath}`)

  const ver = run.listings.map(l => ({
    podcast_id: bySlug.get(l.slug)!.id,
    status: l.status,
    media_type: l.media_type,
    reasons: l.reasons,
    duplicate_of: l.duplicate_of ? bySlug.get(l.duplicate_of)!.id : null,
    evidence: { ...l.evidence, removal: l.removal },
    review_queue: l.review_queue,
    checked_on: run.checked_on,
    updated_at: new Date().toISOString(),
  }))
  for (let i = 0; table && i < ver.length; i += 200) {
    const { error } = await db.from('podcast_verification').upsert(ver.slice(i, i + 200))
    if (error) throw new Error(`podcast_verification: ${error.message}`)
  }
  if (redirects.length) {
    const { error } = await db.from('redirects').insert(redirects)
    if (error) throw new Error(`redirects: ${error.message}`)
  }
  const unpublish = remove.map(l => bySlug.get(l.slug)!.id)
  for (let i = 0; i < unpublish.length; i += 200) {
    const { error } = await db.from('podcasts').update({ is_published: false }).in('id', unpublish.slice(i, i + 200))
    if (error) throw new Error(`podcasts: ${error.message}`)
  }
  writeFileSync(REMOVED_FILE, JSON.stringify(removedSlugs(run), null, 1) + '\n')
  console.log(`Wrote ${table ? ver.length : 0} verification rows, ${redirects.length} redirects, unpublished ${unpublish.length}. ${REMOVED_FILE} updated: commit and deploy it.`)
}

if (require.main === module) main().catch(e => { console.error(e); process.exit(1) })
