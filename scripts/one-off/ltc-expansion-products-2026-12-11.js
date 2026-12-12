/**
 * Seed affiliate expansion products + placements (11 Dec 2026).
 *
 * 96 new unique products: 18 games, 6 gifts, 20 listening, 13 recording,
 * 38 books and 1 audiobook edition. (Audio-Technica ATH-M50x appears in
 * both the listening and recording research; it is seeded once.)
 * Tier A products (direct amazon.co.uk/dp URL verified) are inserted
 * active; Tier B products are inserted inactive with an admin note —
 * verify the link in a live browser, then activate in /admin/affiliates.
 * All URLs carry tag=stark0e5-21. No prices, images or ratings stored.
 *
 * Also inserts placement rows so purchase buttons actually show:
 * the bookshop hub and all five shelves (bookshop-books,
 * bookshop-audiobooks, bookshop-games, bookshop-gifts,
 * bookshop-listening) plus four case pages (kristin-smart,
 * lynette-dawson, maura-murray, heaven-s-gate). Shelf placements are
 * only inserted for products that are active with a URL; case-page
 * placements are inserted regardless and start rendering once a Tier B
 * book is activated. Positions start at 100 so new rows append after
 * any curated shelf rows already in the database.
 *
 * Dry-run by default: prints what would be inserted and writes nothing.
 * Pass --apply to insert. Existing product slugs are never touched and
 * placements upsert with ignoreDuplicates, so re-runs are safe.
 *
 * Usage (from repo root, with .env.local present):
 *   node scripts/one-off/ltc-expansion-products-2026-12-11.js
 *   node scripts/one-off/ltc-expansion-products-2026-12-11.js --apply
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
      path.join(__dirname, 'data', 'ltc-expansion-products-2026-12-11.json'),
      'utf8',
    ),
  );
  const products = data.products;
  const placements = data.placements;
  console.log(`${products.length} products in seed file (${products.filter((p) => p.active).length} active Tier A, ${products.filter((p) => !p.active).length} inactive Tier B).`);
  console.log(`${placements.length} placements in seed file (${placements.filter((p) => p.page_type === 'page').length} bookshop shelf, ${placements.filter((p) => p.page_type === 'case').length} case page).`);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.log('Supabase env vars not found (.env.local). Dry-run only — nothing checked or written.');
    products.forEach((p) => console.log(`  would insert product: ${p.slug} (active=${p.active})`));
    placements.forEach((p) => console.log(`  would place: ${p.slug} -> ${p.page_type}/${p.page_key} @${p.position}`));
    return;
  }

  const { createClient } = require('@supabase/supabase-js');
  const supabase = createClient(url, key);

  // --- products: insert-only, existing slugs untouched ---
  const slugs = products.map((p) => p.slug);
  const { data: existing, error } = await supabase
    .from('affiliate_products')
    .select('slug')
    .in('slug', slugs);
  if (error) throw error;
  const existingSlugs = new Set((existing || []).map((r) => r.slug));
  const fresh = products.filter((p) => !existingSlugs.has(p.slug));
  console.log(`${existingSlugs.size} products already exist (left untouched); ${fresh.length} to insert.`);

  if (!apply) {
    fresh.forEach((p) => console.log(`  would insert product: ${p.slug} (active=${p.active})`));
  } else if (fresh.length > 0) {
    const { error: insertError } = await supabase.from('affiliate_products').insert(fresh);
    if (insertError) throw insertError;
    console.log(`Inserted ${fresh.length} products. Activate Tier B rows in /admin/affiliates after verifying each link live.`);
  }

  // --- placements: resolve slugs to ids, check before insert ---
  const placementSlugs = [...new Set(placements.map((p) => p.slug))];
  const { data: rows, error: lookupError } = await supabase
    .from('affiliate_products')
    .select('id, slug, active, affiliate_url')
    .in('slug', placementSlugs);
  if (lookupError) throw lookupError;
  const bySlug = new Map((rows || []).map((r) => [r.slug, r]));
  // In a dry run the fresh products are not in the DB yet; treat them as
  // present with their seed active flag so the plan prints accurately.
  if (!apply) {
    fresh.forEach((p) => bySlug.set(p.slug, { id: null, slug: p.slug, active: p.active, affiliate_url: p.affiliate_url }));
  }

  const toInsert = [];
  for (const placement of placements) {
    const product = bySlug.get(placement.slug);
    if (!product) {
      console.log(`  skip placement: ${placement.slug} not found (run the batch 1/2 loaders first?)`);
      continue;
    }
    if (placement.page_type === 'page' && (!product.active || !product.affiliate_url)) {
      console.log(`  skip shelf placement: ${placement.slug} is not active yet`);
      continue;
    }
    toInsert.push({
      product_id: product.id,
      page_type: placement.page_type,
      page_key: placement.page_key,
      position: placement.position,
      note: placement.note || null,
      slug: placement.slug,
    });
  }

  const { data: existingPlacements, error: placementsError } = await supabase
    .from('affiliate_placements')
    .select('product_id, page_type, page_key')
    .in('page_key', [...new Set(placements.map((p) => p.page_key))]);
  if (placementsError) throw placementsError;
  const existingKeys = new Set(
    (existingPlacements || []).map((r) => `${r.product_id}|${r.page_type}|${r.page_key}`),
  );
  const newPlacements = toInsert.filter(
    (p) => !p.product_id || !existingKeys.has(`${p.product_id}|${p.page_type}|${p.page_key}`),
  );
  console.log(`${toInsert.length - newPlacements.length} placements already exist; ${newPlacements.length} to insert.`);

  if (!apply) {
    newPlacements.forEach((p) => console.log(`  would place: ${p.slug} -> ${p.page_type}/${p.page_key} @${p.position}`));
    console.log('Dry run — re-run with --apply to write.');
    return;
  }
  if (newPlacements.length === 0) return;
  const { error: placementError } = await supabase
    .from('affiliate_placements')
    .upsert(
      newPlacements.map(({ slug, ...row }) => row),
      { onConflict: 'product_id,page_type,page_key', ignoreDuplicates: true },
    );
  if (placementError) throw placementError;
  console.log(`Inserted ${newPlacements.length} placements. Bookshop shelves revalidate hourly, so allow up to an hour for them to show.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
