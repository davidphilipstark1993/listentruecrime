import type { SupabaseClient } from '@supabase/supabase-js'
import { monetisedPages } from '@/lib/affiliates/analytics'
import { extractAffiliateSlugs } from '@/lib/affiliates/mdx'
import { getAllPosts } from '@/lib/blog'
import type { AffiliatePlacement, AffiliateProduct } from '@/lib/types/database'
import { readAll } from './store'

/** Pages that carry at least one live affiliate link — same rule as /admin/affiliates. */
export async function eligiblePaths(db: SupabaseClient): Promise<Set<string>> {
  const products = await readAll<AffiliateProduct>(() => db.from('affiliate_products').select('id, slug, active, affiliate_url').order('id'))
  const placements = await readAll<AffiliatePlacement>(() => db.from('affiliate_placements').select('*').order('id'))
  const inline: Record<string, string[]> = {}
  for (const post of getAllPosts()) {
    for (const slug of extractAffiliateSlugs(post.content)) (inline[slug] ??= []).push(post.slug)
  }
  return new Set(monetisedPages(products, placements, inline).map(p => p.path))
}
