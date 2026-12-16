// Reads each show's own RSS feed and records dated facts in podcast_feed_facts.
//
//   npx tsx scripts/podcast-facts/sync.ts                      refresh every known feed
//   npx tsx scripts/podcast-facts/sync.ts --seed matches.json  add newly matched feeds
//   ... --out file.json                                        write to a file, not the database
//
// Only feeds already matched to a listing are read; nothing here guesses a match.
import { existsSync, readFileSync, writeFileSync } from 'fs'
import Parser from 'rss-parser'
import { createAdminClient } from '@/lib/supabase/admin'
import { readAll } from '@/lib/adsense/inventory'
import { feedStats, overlap, COPIED_AT } from '@/lib/podcast-facts/compute'
import { stripHtml } from '@/lib/utils'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')
const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined }

interface Target { podcast_id: string; feed_url: string; apple_id: number | null; apple_url: string | null; match_basis: string[] }

/** Episode counts from Apple's free lookup API, 150 ids a call. Missing ids are just left out. */
async function appleCounts(ids: number[]): Promise<Map<number, number>> {
  const out = new Map<number, number>()
  for (let i = 0; i < ids.length; i += 150) {
    try {
      const res = await fetch(`https://itunes.apple.com/lookup?id=${ids.slice(i, i + 150).join(',')}`, { signal: AbortSignal.timeout(30_000) })
      const json = await res.json() as { results?: { collectionId: number; trackCount?: number }[] }
      for (const r of json.results ?? []) if (r.trackCount) out.set(r.collectionId, r.trackCount)
    } catch { /* counts are optional */ }
    await new Promise(r => setTimeout(r, 3500))
  }
  return out
}
const FIELDS = ['description', 'short_description', 'newsletter_worthy_summary', 'host_bio'] as const

/** Feed text. Network failures are retried; a definite HTTP error is not. */
async function read(url: string): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (podcast directory fact check)' }, signal: AbortSignal.timeout(60_000) })
      if (res.status >= 400 && res.status < 500 && res.status !== 429) throw Object.assign(new Error(`HTTP ${res.status}`), { final: true })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return await res.text()
    } catch (e) {
      if ((e as { final?: boolean }).final || attempt >= 4) throw e
      await new Promise(r => setTimeout(r, 3000 * attempt))
    }
  }
}

async function main() {
  const podcasts = new Map((await readAll<any>('podcasts', `id, slug, ${FIELDS.join(', ')}`, ['is_published', true])).map(p => [p.id, p]))
  const seed = arg('--seed')
  const targets: Target[] = seed
    ? JSON.parse(readFileSync(seed, 'utf8'))
    : await readAll<Target>('podcast_feed_facts', 'podcast_id, feed_url, apple_id, apple_url, match_basis')

  const apple = await appleCounts(Array.from(new Set(targets.map(t => t.apple_id).filter((id): id is number => !!id))))
  const parser = new Parser({ customFields: { feed: ['itunes:type'], item: [['itunes:episodeType', 'episodeType'], ['itunes:season', 'seasonNo']] } })
  const today = new Date().toISOString().slice(0, 10)
  const rows: any[] = []
  const failed: string[] = []

  async function one(t: Target) {
    const p = podcasts.get(t.podcast_id)
    if (!p || !t.feed_url) return
    try {
      const feed: any = await parser.parseString(await read(t.feed_url))
      const publisher = stripHtml(feed.itunes?.author ?? feed.itunes?.owner?.name)
      const appleCount = t.apple_id ? apple.get(t.apple_id) ?? null : null
      const stats = feedStats(feed.items ?? [], today, publisher, appleCount)
      const type = String(feed['itunes:type'] ?? '').trim().toLowerCase()
      if (!stats.recent_episodes.length) throw new Error('no episodes')
      const blurb = [feed.description, feed.itunes?.summary, feed.itunes?.subtitle, ...(feed.items ?? []).slice(0, 5).map((i: any) => i.contentSnippet ?? i.content)]
        .map(x => stripHtml(String(x ?? ''))).join(' ')
      rows.push({
        podcast_id: t.podcast_id, apple_id: t.apple_id, apple_url: t.apple_url, feed_url: t.feed_url, match_basis: t.match_basis,
        feed_title: stripHtml(feed.title), publisher: publisher || null,
        is_explicit: /^(yes|true|explicit)$/i.test(String(feed.itunes?.explicit ?? '')),
        copied_fields: FIELDS.filter(f => overlap(stripHtml(p[f]), blurb) >= COPIED_AT),
        apple_episode_count: appleCount,
        itunes_type: type === 'serial' || type === 'episodic' ? type : null,
        checked_on: today, ...stats,
      })
    } catch (e) {
      failed.push(`${p.slug}: ${(e as Error).message.slice(0, 80)}`)
    }
  }
  const queue = [...targets]
  await Promise.all(Array.from({ length: 6 }, async () => { for (let t; (t = queue.shift()); ) await one(t) }))

  console.log(`${targets.length} feeds, ${rows.length} read, ${failed.length} failed, ${rows.filter(r => r.copied_fields.length).length} listings repeat the show's own copy.`)
  for (const f of failed) console.log('  ', f)
  const out = arg('--out')
  if (out) return writeFileSync(out, JSON.stringify(rows, null, 1))
  const db = createAdminClient()
  for (let i = 0; i < rows.length; i += 100) {
    let batch = rows.slice(i, i + 100)
    let { error } = await db.from('podcast_feed_facts').upsert(batch, { onConflict: 'podcast_id' })
    if (error && /apple_episode_count|itunes_type/.test(error.message)) {
      // Migration 047 not applied yet: store everything else.
      batch = batch.map(({ apple_episode_count, itunes_type, ...r }) => r)
      ;({ error } = await db.from('podcast_feed_facts').upsert(batch, { onConflict: 'podcast_id' }))
    }
    if (error) throw new Error(error.message)
  }
  // A dead feed keeps its last good facts and their date; it is only reported.
}
main().catch(e => { console.error(e); process.exit(1) })
