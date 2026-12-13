// Daily growth sync (.github/workflows/growth-sync.yml). See GROWTH_REPORTING.md.
// Safe to re-run at any time: every write is keyed on its natural identity.
import { createClient } from '@supabase/supabase-js'
import { alertEmail, alertKey, needsAlert } from '@/lib/growth/alerts'
import { addDays, ukDate } from '@/lib/growth/dates'
import { exportToDrive } from '@/lib/growth/drive-export'
import { log } from '@/lib/growth/log'
import {
  collectAffiliateClicks, collectCommissions, collectContent, collectLeads, collectShop, collectSubscribers,
} from '@/lib/growth/sources/database'
import { collectGa4 } from '@/lib/growth/sources/ga4'
import { collectGsc } from '@/lib/growth/sources/gsc'
import { collectInspections } from '@/lib/growth/sources/inspection'
import { collectNewsletter } from '@/lib/growth/sources/sendgrid'
import { collectSeo } from '@/lib/growth/sources/seo'
import { collectTasks } from '@/lib/growth/sources/tasks'
import { loadSources, mustWrite, retryingFetch, runSource } from '@/lib/growth/store'
import type { CollectorResult, SourceStatus } from '@/lib/growth/types'
import { refreshWeeks } from '@/lib/growth/weekly'
import { notifyAdmin } from '@/lib/email/adminNotify'
import { sanitizeEnv } from '@/lib/utils'

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Supabase credentials are not set')
  const db = createClient(sanitizeEnv(url), sanitizeEnv(key), {
    auth: { autoRefreshToken: false, persistSession: false }, global: { fetch: retryingFetch },
  })
  const now = new Date()
  const runKey = process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT ?? 1}` : `local-${now.toISOString()}`
  await mustWrite(db.from('growth_runs').upsert({ run_key: runKey, started_at: now.toISOString(), status: 'running' }))

  const force = process.env.GROWTH_BACKFILL === 'true'
  const synced = new Set((await loadSources(db)).filter(s => s.last_success_at).map(s => s.source))
  const backfill = (source: string) => ({ backfill: force || !synced.has(source) }) // a new source fills its own history

  const jobs: [string, () => Promise<CollectorResult>][] = [
    ['gsc', () => collectGsc(now, backfill('gsc'))],
    ['url_inspection', () => collectInspections(now, db)],
    ['ga4', () => collectGa4(now, db, backfill('ga4'))],
    ['affiliate_clicks', () => collectAffiliateClicks(now, db)],
    ['commissions', () => collectCommissions(now, db)],
    ['leads', () => collectLeads(now, db)],
    ['shop', () => collectShop(now, db)],
    ['subscribers', () => collectSubscribers(now, db)],
    ['newsletter', () => collectNewsletter(now, db)],
    ['content', () => collectContent(now, db)],
    ['technical_seo', () => collectSeo(now)],
    ['tasks', () => collectTasks(now)],
  ]
  const results: Record<string, SourceStatus> = {}
  let filledHistory = force || !synced.has('weekly_snapshot')
  for (const [source, collect] of jobs) {
    results[source] = await runSource(db, source, collect)
    if (!synced.has(source) && (results[source] === 'ok' || results[source] === 'partial')) filledHistory = true
  }
  results.weekly_snapshot = await runSource(db, 'weekly_snapshot', () => refreshWeeks(db, now, filledHistory ? 60 : 6))
  results.drive_export = await runSource(db, 'drive_export', () => exportToDrive(db))

  const rows = await loadSources(db)
  let due = rows.filter(r => needsAlert(r, now))
  if (due.length) {
    const { subject, text } = alertEmail(due)
    const sent = await notifyAdmin(subject, text)
    log(sent ? 'alert_sent' : 'alert_not_sent')
    if (!sent) due = [] // try again tomorrow
  }
  for (const r of rows) {
    const key = alertKey(r)
    if (due.includes(r)) await mustWrite(db.from('growth_sources').update({ alerted_key: key, alerted_at: now.toISOString() }).eq('source', r.source))
    else if (!key && r.alerted_key) await mustWrite(db.from('growth_sources').update({ alerted_key: null, alerted_at: null }).eq('source', r.source))
  }

  const statuses = Object.values(results)
  const failed = statuses.includes('failed')
  const status = failed ? 'failed' : statuses.some(s => s !== 'ok' && s !== 'unavailable') ? 'partial' : 'ok'
  await mustWrite(db.from('growth_runs').update({ finished_at: new Date().toISOString(), status, results }).eq('run_key', runKey))
  await mustWrite(db.from('growth_runs').delete().lt('started_at', `${addDays(ukDate(now), -90)}T00:00:00Z`))
  log('run_finished', { status, ms: Date.now() - now.getTime() })
  if (failed) process.exitCode = 1
}

main().catch(async err => {
  // The database itself is unreachable or unmigrated, so nothing could be recorded there.
  log('run_crashed', { kind: err instanceof Error ? err.name : 'unknown' })
  await notifyAdmin('Growth report: the daily sync could not run', 'The sync stopped before it could record a result. Open the latest "Growth Report Sync" run in GitHub Actions, and check that the database is reachable and migration 043 is applied.')
  process.exit(1)
})
