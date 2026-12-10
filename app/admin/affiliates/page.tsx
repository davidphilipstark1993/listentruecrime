import { createAdminClient } from '@/lib/supabase/admin'
import { AffiliateManager } from '@/components/admin/affiliate-manager'
import { AFFILIATE_MARKETPLACE_LABELS, affiliateUrlWarning, getAffiliateProvider } from '@/lib/affiliates/providers'
import { extractAffiliateSlugs } from '@/lib/affiliates/mdx'
import { getAllPosts } from '@/lib/blog'
import type {
  AffiliatePlacement,
  AffiliateProduct,
  AffiliateProductCheck,
  AffiliateProductClickStats,
  AffiliateProductLink,
  AffiliateProductMissingTag,
} from '@/lib/types/database'

export const dynamic = 'force-dynamic'

interface RecentClick {
  id: number
  created_at: string
  product_slug: string | null
  provider: string
  page_path: string
  placement: string | null
  marketplace: string | null
}

// Which articles reference each product inline (<FurtherReading> /
// <AffiliateProduct> in their MDX) — those placements live in the article
// text rather than the placements table.
function getInlineUsage(): Record<string, string[]> {
  const usage: Record<string, string[]> = {}
  for (const post of getAllPosts()) {
    for (const slug of extractAffiliateSlugs(post.content)) (usage[slug] ??= []).push(post.slug)
  }
  return usage
}

type Row = { label: string; href?: string; clicks: number }

function tally<T>(items: T[], key: (item: T) => string): [string, number][] {
  const counts = new Map<string, number>()
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1)
  return Array.from(counts.entries()).sort((a, b) => b[1] - a[1])
}

function ClickTable({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <div className="card p-5">
      <h3 className="text-sm font-medium text-stone mb-3">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-stone-subtle">No clicks in the last 30 days.</p>
      ) : (
        <ul className="space-y-1.5">
          {rows.slice(0, 10).map(r => (
            <li key={r.label} className="flex justify-between gap-3 text-xs">
              {r.href ? <a href={r.href} className="text-stone-muted hover:text-stone truncate">{r.label}</a> : <span className="text-stone-muted truncate">{r.label}</span>}
              <span className="text-stone tabular-nums">{r.clicks}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// Click reads tolerate migration 040 not being applied yet: the
// marketplace column may not exist. Retry without it rather than
// losing the whole analytics section.
async function fetchClicks(admin: ReturnType<typeof createAdminClient>, since: string) {
  const withMarketplace = await admin
    .from('affiliate_clicks')
    .select('id, created_at, product_slug, provider, page_path, placement, marketplace')
    .order('created_at', { ascending: false })
    .limit(50)
  const last30 = await admin
    .from('affiliate_clicks')
    .select('product_slug, provider, page_path, marketplace')
    .gte('created_at', since)
    .limit(10000)
  if (!withMarketplace.error && !last30.error) {
    return {
      clicks: (withMarketplace.data ?? []) as RecentClick[],
      last30: (last30.data ?? []) as Pick<RecentClick, 'product_slug' | 'provider' | 'page_path' | 'marketplace'>[],
      marketplaceAvailable: true,
    }
  }
  const legacyClicks = await admin
    .from('affiliate_clicks')
    .select('id, created_at, product_slug, provider, page_path, placement')
    .order('created_at', { ascending: false })
    .limit(50)
  const legacy30 = await admin
    .from('affiliate_clicks')
    .select('product_slug, provider, page_path')
    .gte('created_at', since)
    .limit(10000)
  return {
    clicks: ((legacyClicks.data ?? []) as Omit<RecentClick, 'marketplace'>[]).map(c => ({ ...c, marketplace: null })),
    last30: ((legacy30.data ?? []) as Pick<RecentClick, 'product_slug' | 'provider' | 'page_path'>[]).map(c => ({ ...c, marketplace: null })),
    marketplaceAvailable: false,
  }
}

async function getData() {
  const admin = createAdminClient()
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const [products, placements, stats, clickData, links, missingTag] = await Promise.all([
    admin.from('affiliate_products').select('*').order('created_at', { ascending: false }),
    admin.from('affiliate_placements').select('*').order('position', { ascending: true }),
    admin.from('affiliate_product_click_stats').select('*'),
    fetchClicks(admin, since),
    // Migration 039 tables — absent until Daveo applies it; fail soft.
    admin.from('affiliate_product_links').select('*').order('marketplace', { ascending: true }),
    admin.from('affiliate_products_missing_tag').select('*'),
  ])
  return {
    products: (products.data ?? []) as AffiliateProduct[],
    placements: (placements.data ?? []) as AffiliatePlacement[],
    stats: (stats.data ?? []) as AffiliateProductClickStats[],
    clicks: clickData.clicks,
    last30: clickData.last30,
    marketplaceAvailable: clickData.marketplaceAvailable,
    links: (links.data ?? []) as AffiliateProductLink[],
    linksError: links.error?.message ?? null,
    missingTag: (missingTag.data ?? []) as AffiliateProductMissingTag[],
    missingTagError: missingTag.error?.message ?? null,
    error: products.error?.message ?? null,
  }
}

export default async function AdminAffiliatesPage() {
  const { products, placements, stats, clicks, last30, marketplaceAvailable, links, linksError, missingTag, missingTagError, error } = await getData()
  const inlineUsage = getInlineUsage()
  const liveCount = products.filter(p => p.active && p.affiliate_url).length
  const linksByProduct = new Map<string, AffiliateProductLink[]>()
  for (const link of links) {
    const list = linksByProduct.get(link.product_id) ?? []
    list.push(link)
    linksByProduct.set(link.product_id, list)
  }

  // Marketplace links whose URL carries no tracking tag (the view only
  // covers the default affiliate_url).
  const linksMissingTag = links.filter(l => {
    const product = products.find(p => p.id === l.product_id)
    return product ? affiliateUrlWarning(product.provider, l.affiliate_url) !== null : false
  })

  // Live products that appear nowhere: no placement and no inline use.
  // (Audiobooks are excluded — they show under their book.)
  const unplaced = products.filter(p => {
    if (!p.active || !p.affiliate_url) return false
    if (p.slug.endsWith('-audiobook')) return false
    return !placements.some(pl => pl.product_id === p.id) && !(inlineUsage[p.slug]?.length)
  })

  return (
    <div className="p-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="heading-display text-2xl mb-1">Affiliate products</h1>
        <p className="text-stone-subtle text-sm">
          {products.length} products · {liveCount} live. A product only appears on the site when it is switched on,
          has an affiliate URL, and has been added to at least one page (or placed inline in an article).
        </p>
      </div>

      {error && (
        <div className="card p-4 mb-6 border-amber-900/40 text-amber-400 text-sm">
          Could not load affiliate products: {error}. If the table is missing, run
          <code className="mx-1 text-xs">supabase/migrations/013_affiliate_products.sql</code>
          in the Supabase SQL editor.
        </div>
      )}

      {(linksError || missingTagError) && (
        <div className="card p-4 mb-6 border-amber-900/40 text-amber-400 text-sm">
          Marketplace links and the missing-tag report need migrations 039–040 — run{' '}
          <code className="mx-1 text-xs">supabase/migrations/039_affiliate_marketplace_links.sql</code> and{' '}
          <code className="mx-1 text-xs">040_affiliate_click_marketplace.sql</code> in the Supabase SQL editor.
          Products and placements below still work.
        </div>
      )}

      {(missingTag.length > 0 || linksMissingTag.length > 0) && (
        <div className="card p-5 mb-6 border-amber-900/40">
          <h2 className="font-serif text-base text-amber-400 mb-1">Missing tracking tags — these clicks earn nothing</h2>
          <p className="text-stone-subtle text-xs mb-3">
            A link without a <code>tag=</code> parameter is an ordinary Amazon link, not an Associates link.
            Replace each URL with the one from Associates Central (SiteStripe or the link builder).
          </p>
          <ul className="space-y-1.5 text-xs">
            {missingTag.map(p => (
              <li key={p.id} className="text-stone-muted">
                <span className="text-stone">{p.title}</span> <span className="font-mono text-stone-subtle">{p.slug}</span>
                {' '}— default link has no tracking tag
              </li>
            ))}
            {linksMissingTag.map(l => {
              const product = products.find(p => p.id === l.product_id)
              return (
                <li key={l.id} className="text-stone-muted">
                  <span className="text-stone">{product?.title ?? l.product_id}</span>{' '}
                  — {AFFILIATE_MARKETPLACE_LABELS[l.marketplace] ?? l.marketplace} link has no tracking tag
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <AffiliateManager products={products} placements={placements} stats={stats} inlineUsage={inlineUsage} links={links} />

      <div className="mt-12">
        <h2 className="font-serif text-lg text-stone mb-1">Products with nowhere to be found</h2>
        <p className="text-stone-subtle text-xs mb-4">
          Live products with no page placement and no inline article use — they earn nothing until they are placed somewhere.
        </p>
        {unplaced.length === 0 ? (
          <p className="text-xs text-stone-subtle">Every live product is placed on at least one page.</p>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  {['Product', 'Provider', 'Clicks (30d / all)'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-stone-subtle text-xs font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {unplaced.map(p => {
                  const s = stats.find(x => x.product_id === p.id)
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 text-stone text-xs">{p.title} <span className="text-stone-subtle font-mono">{p.slug}</span></td>
                      <td className="px-4 py-2.5 text-stone-muted text-xs">{getAffiliateProvider(p.provider)?.name ?? p.provider}</td>
                      <td className="px-4 py-2.5 text-stone text-xs tabular-nums">{s?.clicks_30d ?? 0} / {s?.total_clicks ?? 0}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-12">
        <h2 className="font-serif text-lg text-stone mb-1">Clicks, last 30 days</h2>
        <p className="text-stone-subtle text-xs mb-4">
          {last30.length} outbound affiliate clicks. The same events are in Google Analytics as <code>affiliate_click</code>.
          {!marketplaceAvailable && ' Marketplace breakdown needs migration 040.'}
        </p>
        <div className="grid md:grid-cols-3 gap-4">
          <ClickTable title="By product" rows={tally(last30, c => c.product_slug ?? '(unmanaged link)').map(([label, n]) => ({ label, clicks: n }))} />
          <ClickTable title="By page" rows={tally(last30, c => c.page_path).map(([label, n]) => ({ label, href: label, clicks: n }))} />
          <ClickTable title="By provider" rows={tally(last30, c => c.provider).map(([id, n]) => ({ label: getAffiliateProvider(id)?.name ?? id, clicks: n }))} />
        </div>
        {marketplaceAvailable && (
          <div className="grid md:grid-cols-3 gap-4 mt-4">
            <ClickTable
              title="By marketplace"
              rows={tally(last30, c => c.marketplace ?? 'uk').map(([id, n]) => ({ label: AFFILIATE_MARKETPLACE_LABELS[id] ?? id, clicks: n }))}
            />
          </div>
        )}
      </div>

      <div className="mt-12">
        <h2 className="font-serif text-lg text-stone mb-1 mt-2">Recent clicks</h2>
        <p className="text-stone-subtle text-xs mb-4">Last 50 outbound affiliate clicks. No personal data is recorded.</p>
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.06]">
                {['When', 'Product', 'Provider', 'Marketplace', 'Page', 'Placement'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-stone-subtle text-xs font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {clicks.map(c => (
                <tr key={c.id}>
                  <td className="px-4 py-2.5 text-stone-subtle text-xs whitespace-nowrap">
                    {new Date(c.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="px-4 py-2.5 text-stone text-xs">{c.product_slug ?? '—'}</td>
                  <td className="px-4 py-2.5 text-stone-muted text-xs">{getAffiliateProvider(c.provider)?.name ?? c.provider}</td>
                  <td className="px-4 py-2.5 text-stone-muted text-xs">{c.marketplace ? AFFILIATE_MARKETPLACE_LABELS[c.marketplace] ?? c.marketplace : '—'}</td>
                  <td className="px-4 py-2.5 text-xs"><a href={c.page_path} className="text-crimson hover:underline">{c.page_path}</a></td>
                  <td className="px-4 py-2.5 text-stone-subtle text-xs">{c.placement ?? '—'}</td>
                </tr>
              ))}
              {clicks.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-stone-subtle text-sm">No clicks yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
