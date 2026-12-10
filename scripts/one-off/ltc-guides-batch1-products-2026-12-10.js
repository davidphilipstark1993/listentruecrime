// One-off: add the 19 verified products for the Batch 1 buying guides
// (games, headphones, microphones) to affiliate_products.
// 11 Tier A products are inserted active: true (exact amazon.co.uk URL
// surfaced in search, ASIN + title confirmed). 8 Tier B products are
// inserted active: false with an admin note — verify each URL in a live
// browser first, then set active in /admin/affiliates.
// All URLs carry tag stark0e5-21. No prices, images or ratings are stored.
// Verification sheet: workspace/proactivity/ltc-guides-batch1-products-verified.md
//
// Safe to re-run: existing products (by slug) are never touched.
// Dry run unless --apply is passed.
//   node scripts/one-off/ltc-guides-batch1-products-2026-12-10.js [--apply]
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
const { products } = require('./data/ltc-guides-batch1-products-2026-12-10.json');

async function main() {
  const { data: existing, error } = await supabase.from('affiliate_products').select('id, slug');
  if (error) throw new Error(error.message);
  const ids = new Map(existing.map(p => [p.slug, p.id]));

  const fresh = products.filter(p => !ids.has(p.slug));
  console.log(`${fresh.length} new products (${products.length - fresh.length} already exist)`);
  console.log(`  of which active: ${fresh.filter(p => p.active).length}, inactive (Tier B, verify first): ${fresh.filter(p => !p.active).length}`);
  if (!APPLY) { console.log('dry run — pass --apply to write'); return; }
  if (fresh.length) {
    const { data, error: e } = await supabase.from('affiliate_products').insert(fresh).select('id, slug');
    if (e) throw new Error('product insert: ' + e.message);
    data.forEach(p => ids.set(p.slug, p.id));
  }
  console.log('done');
}
main().catch(e => { console.error(e); process.exitCode = 1; });
