// One-off: Casefile's "Start with" named two episodes that don't exist.
// Case 36 is "Amok" and Case 48 is "Suzy Lamplugh" (iTunes Search API, 13 Dec 2026).
// Shown on /podcasts/casefile-true-crime and /best-true-crime-podcasts.
// Dry run unless --apply. Reads credentials from the .env.local path in LTC_ENV, or the repo root.
const fs = require('fs')
const path = require('path')
const text = fs.readFileSync(process.env.LTC_ENV || path.join(__dirname, '../../.env.local'), 'utf8')
const env = name => {
  const line = text.split('\n').find(l => l.startsWith(name + '='))
  return line.slice(name.length + 1).trim().replace(/^"|"$/g, '').replace(/\\n$/, '')
}
const { createClient } = require('@supabase/supabase-js')
const db = createClient(env('NEXT_PUBLIC_SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'))

const was = 'Case 36 — Amy or Case 48 — Jeanne Doelp'
const now = 'Case 36: Amok or Case 48: Suzy Lamplugh'

;(async () => {
  const { data, error } = await db.from('podcasts').select('best_episode_to_start').eq('slug', 'casefile-true-crime').single()
  if (error) throw new Error(error.message)
  console.log('current:', data.best_episode_to_start)
  if (data.best_episode_to_start !== was) return console.log('not the expected old value; nothing to do')
  if (!process.argv.includes('--apply')) return console.log('would become:', now, '(dry run)')
  const r = await db.from('podcasts').update({ best_episode_to_start: now }).eq('slug', 'casefile-true-crime').eq('best_episode_to_start', was).select('best_episode_to_start')
  if (r.error) throw new Error(r.error.message)
  console.log('updated:', r.data)
})()
