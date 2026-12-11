/**
 * Seed affiliate products for batch 2 buying guides (11 Dec 2026).
 *
 * Dry-run by default: prints what would be inserted and writes nothing.
 * Pass --apply to insert. Existing slugs are never touched.
 * Tier A products (direct amazon.co.uk/dp URL verified) are inserted
 * active; Tier B products are inserted inactive with an admin note —
 * verify the link in a live browser, then activate in /admin/affiliates.
 * All URLs carry tag=stark0e5-21. No prices, images or ratings stored.
 *
 * Usage (from repo root, with .env.local present):
 *   node scripts/one-off/ltc-guides-batch2-products-2026-12-11.js
 *   node scripts/one-off/ltc-guides-batch2-products-2026-12-11.js --apply
 */
const fs = require('fs');
const path = require('path');

function loadEnv() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, '');
  }
}

async function main() {
  loadEnv();
  const apply = process.argv.includes('--apply');
  const data = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, 'data', 'ltc-guides-batch2-products-2026-12-11.json'),
      'utf8',
    ),
  );
  const products = data.products;
  console.log(`${products.length} products in seed file (${products.filter((p) => p.active).length} active Tier A, ${products.filter((p) => !p.active).length} inactive Tier B).`);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.log('Supabase env vars not found (.env.local). Dry-run only — nothing checked or written.');
    products.forEach((p) => console.log(`  would insert: ${p.slug} (active=${p.active})`));
    return;
  }

  const { createClient } = require('@supabase/supabase-js');
  const supabase = createClient(url, key);
  const slugs = products.map((p) => p.slug);
  const { data: existing, error } = await supabase
    .from('affiliate_products')
    .select('slug')
    .in('slug', slugs);
  if (error) throw error;
  const existingSlugs = new Set((existing || []).map((r) => r.slug));
  const fresh = products.filter((p) => !existingSlugs.has(p.slug));
  console.log(`${existingSlugs.size} already exist (left untouched); ${fresh.length} to insert.`);

  if (!apply) {
    fresh.forEach((p) => console.log(`  would insert: ${p.slug} (active=${p.active})`));
    console.log('Dry run — re-run with --apply to write.');
    return;
  }
  if (fresh.length === 0) return;
  const { error: insertError } = await supabase.from('affiliate_products').insert(fresh);
  if (insertError) throw insertError;
  console.log(`Inserted ${fresh.length} products. Activate Tier B rows in /admin/affiliates after verifying each link live.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
