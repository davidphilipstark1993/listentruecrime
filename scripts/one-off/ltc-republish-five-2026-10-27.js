// One-off: five podcasts from the 27 Oct 2026 list already existed as unpublished stubs
// (created 12 Aug, unpublished 25 Oct), so ltc-new-podcasts-2026-10-27.js skipped them.
// This fills ONLY their empty fields from data/ltc-new-podcasts-2026-10-27.json and publishes them.
// Existing title, slug, artwork and is_featured are never touched; non-empty fields are never overwritten.
// Dry run unless --apply is passed.
//   node scripts/one-off/ltc-republish-five-2026-10-27.js [--apply]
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
const SLUGS = ['disgraceland', 'invisible-choir', 'fur-and-loathing', 'a-date-with-dateline', 'true-crime-deadline'];
const SKIP = new Set(['slug', 'title', 'is_featured', 'is_published']);
const empty = v => v == null || v === '' || (Array.isArray(v) && v.length === 0) ||
  (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0);

async function main() {
  console.log(APPLY ? 'APPLYING' : 'DRY RUN (use --apply to write)');
  const src = require('./data/ltc-new-podcasts-2026-10-27.json').filter(r => SLUGS.includes(r.slug));
  const { data, error } = await supabase.from('podcasts').select('*').in('slug', SLUGS);
  if (error) throw new Error(error.message);
  for (const r of src) {
    const ex = data.find(d => d.slug === r.slug);
    if (!ex) { console.log(`skip (not found): ${r.slug}`); continue; }
    const patch = {};
    for (const [k, v] of Object.entries(r)) {
      if (SKIP.has(k) || !(k in ex) || empty(v)) continue;
      if (empty(ex[k])) patch[k] = v;
    }
    patch.is_published = true;
    console.log(`${r.slug} (was published=${ex.is_published}): set ${Object.keys(patch).join(', ')}`);
    if (!APPLY) continue;
    const { error: e } = await supabase.from('podcasts').update(patch).eq('id', ex.id);
    if (e) { console.error('FAILED', r.slug, e.message); process.exitCode = 1; return; }
  }
  console.log('done');
}
main().catch(e => { console.error(e); process.exit(1); });
