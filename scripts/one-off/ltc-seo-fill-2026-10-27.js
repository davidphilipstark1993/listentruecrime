// One-off: fill SEO/meta fields and episode_length on the 44 podcasts loaded on 27 Oct 2026.
// Only fills fields that are currently empty; never overwrites. Text is built purely from each
// show's own stored facts (title, description, format, host, producer) and, for episode_length,
// the real <itunes:duration> values in its RSS feed. No verdicts, ratings or other opinions.
// Dry run unless --apply is passed.
//   node scripts/one-off/ltc-seo-fill-2026-10-27.js [--apply]
const fs = require('fs');
const path = require('path');
const lines = fs.readFileSync(path.join(__dirname, '../../.env.local'), 'utf8').split('\n');
function get(name) {
  const line = lines.find(l => l.startsWith(name + '='));
  let v = line.slice(name.length + 1).trim();
  if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
  return v.replace(/\\n$/, '');
}
const { createClient } = require('../../node_modules/@supabase/supabase-js');
const supabase = createClient(get('NEXT_PUBLIC_SUPABASE_URL'), get('SUPABASE_SERVICE_ROLE_KEY'));
const APPLY = process.argv.includes('--apply');
// 39 inserted 27 Oct 2026 19:01 UTC + the 5 stubs republished the same day.
const LOADED_AFTER = '2026-10-27T19:00:00Z';
const FIVE = ['disgraceland', 'invisible-choir', 'fur-and-loathing', 'a-date-with-dateline', 'true-crime-deadline'];
const blank = v => v == null || String(v).trim() === '';

function trimTo(text, max) {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sentence = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  if (sentence >= 80) return cut.slice(0, sentence + 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:\-–]$/, '') + '…';
}
function seoTitle(title) {
  const hasWord = /podcast/i.test(title);
  const options = hasWord
    ? [`${title} Review | ListenTrueCrime`, `${title} Review`]
    : [`${title} Podcast Review | ListenTrueCrime`, `${title} Review | ListenTrueCrime`, `${title} Review`];
  for (const t of options) {
    if (t.length <= 60) return t;
  }
  return `${title} Review`;
}
function metaDescription(p) {
  const base = trimTo(p.short_description || p.description || '', 155);
  const tail = ' Details and where to listen on ListenTrueCrime.';
  return base && base.length + tail.length <= 155 ? base + tail : base;
}
function parseDuration(s) {
  const parts = s.trim().split(':').map(Number);
  if (parts.some(Number.isNaN)) return null;
  return parts.reduce((a, n) => a * 60 + n, 0);
}
async function episodeLength(rss) {
  if (!rss) return null;
  try {
    const res = await fetch(rss, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'ListenTrueCrime-metadata/1.0' } });
    if (!res.ok) return null;
    const xml = await res.text();
    const secs = [...xml.matchAll(/<itunes:duration>\s*([\d:]+)\s*<\/itunes:duration>/g)]
      .map(m => parseDuration(m[1])).filter(n => n && n > 60).slice(0, 20);
    if (secs.length < 3) return null;
    secs.sort((a, b) => a - b);
    const mins = Math.round(secs[Math.floor(secs.length / 2)] / 60);
    return mins >= 90 ? `About ${Math.floor(mins / 60)} hr ${mins % 60} min` : `About ${mins} min`;
  } catch { return null; }
}

async function main() {
  console.log(APPLY ? 'APPLYING' : 'DRY RUN (use --apply to write)');
  const { data, error } = await supabase.from('podcasts').select('*')
    .or(`created_at.gte.${LOADED_AFTER},slug.in.(${FIVE.join(',')})`);
  if (error) throw new Error(error.message);
  console.log(`${data.length} podcasts in scope`);
  let n = 0;
  for (const p of data.sort((a, b) => a.slug.localeCompare(b.slug))) {
    const want = {
      seo_title: seoTitle(p.title),
      meta_description: metaDescription(p),
      og_title: !/podcast/i.test(p.title) && p.title.length + 21 <= 60 ? `${p.title} – True Crime Podcast` : p.title,
      og_description: metaDescription(p),
    };
    if (blank(p.episode_length)) want.episode_length = await episodeLength(p.rss_url);
    const patch = {};
    for (const [k, v] of Object.entries(want)) if (!blank(v) && blank(p[k])) patch[k] = v;
    if (!Object.keys(patch).length) { console.log(`- ${p.slug}: nothing to fill`); continue; }
    console.log(`\n${p.slug}`);
    for (const [k, v] of Object.entries(patch)) console.log(`  ${k} (${String(v).length}): ${v}`);
    if (blank(want.episode_length) && blank(p.episode_length)) console.log('  episode_length: no usable RSS durations, left blank');
    if (!APPLY) continue;
    const { error: e } = await supabase.from('podcasts').update(patch).eq('id', p.id);
    if (e) { console.error('FAILED', p.slug, e.message); process.exitCode = 1; return; }
    n++;
  }
  console.log(APPLY ? `\ndone, ${n} rows updated` : '\ndry run complete');
}
main().catch(e => { console.error(e); process.exit(1); });
