import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase/admin'
import { AffiliateManager } from '@/components/admin/affiliate-manager'
import { EarningsImport } from '@/components/admin/earnings-import'
import {
  AFFILIATE_CATEGORIES,
  AFFILIATE_MARKETPLACE_LABELS,
  affiliateUrlWarning,
  getAffiliateProvider,
  validateAffiliateUrl,
} from '@/lib/affiliates/providers'
import { clicksByCategory, monetisedPages, zeroClickPages } from '@/lib/affiliates/analytics'
import { summariseEarnings } from '@/lib/affiliates/earnings'
import { extractAffiliateSlugs } from '@/lib/affiliates/mdx'
import { getAllPosts } from '@/lib/blog'
import type {
  AffiliateEarning,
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

const RANGES = [
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
  { days: 365, label: '12 months' },
] as const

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
        <p className="text-xs text-stone-subtle">No clicks in this period.</p>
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
  const rangeClicks = await admin
    .from('affiliate_clicks')
    .select('product_slug, provider, page_path, marketplace')
    .gte('created_at', since)
    .limit(10000)
  if (!withMarketplace.error && !rangeClicks.error) {
    return {
      clicks: (withMarketplace.data ?? []) as RecentClick[],
      rangeClicks: (rangeClicks.data ?? []) as Pick<RecentClick, 'product_slug' | 'provider' | 'page_path' | 'marketplace'>[],
      marketplaceAvailable: true,
    }
  }
  const legacyClicks = await admin
    .from('affiliate_clicks')
    .select('id, created_at, product_slug, provider, page_path, placement')
    .order('created_at', { ascending: false })
    .limit(50)
  const legacyRange = await admin
    .from('affiliate_clicks')
    .select('product_slug, provider, page_path')
    .gte('created_at', since)
    .limit(10000)
  return {
    clicks: ((legacyClicks.data ?? []) as Omit<RecentClick, 'marketplace'>[]).map(c => ({ ...c, marketplace: null })),
    rangeClicks: ((legacyRange.data ?? []) as Pick<RecentClick, 'product_slug' | 'provider' | 'page_path'>[]).map(c => ({ ...c, marketplace: null })),
    marketplaceAvailable: false,
  }
}

async function getData(rangeDays: number) {
  const admin = createAdminClient()
  const since = new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000).toISOString()
  const [products, placements, stats, clickData, links, missingTag, earnings] = await Promise.all([
    admin.from('affiliate_products').select('*').order('created_at', { ascending: false }),
    admin.from('affiliate_placements').select('*').order('position', { ascending: true }),
    admin.from('affiliate_product_click_stats').select('*'),
    fetchClicks(admin, since),
    // Migration 039 tables — absent until Daveo applies it; fail soft.
    admin.from('affiliate_product_links').select('*').order('marketplace', { ascending: true }),
    admin.from('affiliate_products_missing_tag').select('*'),
    // Migration 042 — imported Amazon earnings actuals; fail soft.
    admin.from('affiliate_earnings').select('*').order('report_date', { ascending: false }).limit(5000),
  ])
  return {
    products: (products.data ?? []) as AffiliateProduct[],
    placements: (placements.data ?? []) as AffiliatePlacement[],
    stats: (stats.data ?? []) as AffiliateProductClickStats[],
    clicks: clickData.clicks,
    rangeClicks: clickData.rangeClicks,
    marketplaceAvailable: clickData.marketplaceAvailable,
    links: (links.data ?? []) as AffiliateProductLink[],
    linksError: links.error?.message ?? null,
    missingTag: (missingTag.data ?? []) as AffiliateProductMissingTag[],
    missingTagError: missingTag.error?.message ?? null,
    earnings: (earnings.data ?? []) as AffiliateEarning[],
    earningsError: earnings.error?.message ?? null,
    error: products.error?.message ?? null,
  }
}

export default async function AdminAffiliatesPage({ searchParams }: { searchParams: { range?: string } }) {
  const rangeDays = RANGES.some(r => String(r.days) === searchParams.range) ? Number(searchParams.range) : 30
  const { products, placements, stats, clicks, rangeClicks, marketplaceAvailable, links, linksError, missingTag, missingTagError, earnings, earningsError, error } = await getData(rangeDays)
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

  // --- Analytics derivations (selected range) ---
  const categoryLabels = Object.fromEntries(AFFILIATE_CATEGORIES.map(c => [c.value, c.label]))
  const clicksByPath = tally(rangeClicks, c => c.page_path)
  const bestArticles = clicksByPath.filter(([path]) => path.startsWith('/blog/'))
  const clickedPaths = new Set(rangeClicks.map(c => c.page_path))
  const pagesWithLinks = monetisedPages(products, placements, inlineUsage)
  const quietPages = zeroClickPages(pagesWithLinks, clickedPaths)

  // Tracking problems the missing-tag view does not cover: inactive
  // products whose URL has no tag (they would earn nothing if switched
  // on as-is) and URLs that are not valid for their provider at all.
  const inactiveMissingTag = products.filter(
    p => !p.active && p.affiliate_url && affiliateUrlWarning(p.provider, p.affiliate_url) !== null,
  )
  const invalidUrls = products.filter(p => p.affiliate_url && validateAffiliateUrl(p.provider, p.affiliate_url) !== null)

  // --- Earnings actuals (imported Amazon reports only) ---
  const earningsTotals = summariseEarnings(earnings)
  const earningsByMarketplace = Array.from(
    earnings.reduce((map, row) => {
      const key = `${row.marketplace}|${row.currency}`
      const list = map.get(key) ?? []
      list.push(row)
      map.set(key, list)
      return map
    }, new Map<string, AffiliateEarning[]>()),
  ).map(([key, rows]) => ({ marketplace: key.split('|')[0], totals: summariseEarnings(rows)[0] }))
  const earningsByTrackingId = Array.from(
    earnings.reduce((map, row) => {
      const key = `${row.tracking_id ?? '(no tracking ID)'}|${row.currency}`
      const list = map.get(key) ?? []
      list.push(row)
      map.set(key, list)
      return map
    }, new Map<string, AffiliateEarning[]>()),
  )
    .map(([key, rows]) => ({ trackingId: key.split('|')[0], totals: summariseEarnings(rows)[0] }))
    .sort((a, b) => b.totals.earnings - a.totals.earnings)
  const earningsByMonth = Array.from(
    earnings.reduce((map, row) => {
      const key = `${row.report_date.slice(0, 7)}|${row.currency}`
      const list = map.get(key) ?? []
      list.push(row)
      map.set(key, list)
      return map
    }, new Map<string, AffiliateEarning[]>()),
  )
    .map(([key, rows]) => ({ month: key.split('|')[0], totals: summariseEarnings(rows)[0] }))
    .sort((a, b) => b.month.localeCompare(a.month))
    .slice(0, 12)
  const recentImports = Array.from(
    earnings.reduce((map, row) => {
      const key = `${row.source_filename ?? '(unknown file)'}|${row.imported_at.slice(0, 10)}`
      map.set(key, (map.get(key) ?? 0) + 1)
      return map
    }, new Map<string, number>()),
  )
    .map(([key, rows]) => ({ filename: key.split('|')[0], date: key.split('|')[1], rows }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5)
  const money = (amount: number, currency: string) =>
    amount.toLocaleString('en-GB', { style: 'currency', currency })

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

      {(missingTag.length > 0 || linksMissingTag.length > 0 || inactiveMissingTag.length > 0 || invalidUrls.length > 0) && (
        <div className="card p-5 mb-6 border-amber-900/40">
          <h2 className="font-serif text-base text-amber-400 mb-1">Missing or invalid tracking — these clicks earn nothing</h2>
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
            {inactiveMissingTag.map(p => (
              <li key={p.id} className="text-stone-muted">
                <span className="text-stone">{p.title}</span> <span className="font-mono text-stone-subtle">{p.slug}</span>
                {' '}— switched off, and its link has no tracking tag, so it would earn nothing if switched on as-is
              </li>
            ))}
            {invalidUrls.map(p => (
              <li key={p.id} className="text-stone-muted">
                <span className="text-stone">{p.title}</span> <span className="font-mono text-stone-subtle">{p.slug}</span>
                {' '}— invalid affiliate URL: {validateAffiliateUrl(p.provider, p.affiliate_url ?? '')}
              </li>
            ))}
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
        <div className="flex flex-wrap items-baseline justify-between gap-3 mb-1">
          <h2 className="font-serif text-lg text-stone">Click analytics</h2>
          <div className="flex gap-2 text-xs">
            {RANGES.map(r => (
              <Link
                key={r.days}
                href={`/admin/affiliates?range=${r.days}`}
                className={rangeDays === r.days ? 'text-stone underline' : 'text-stone-subtle hover:text-stone'}
              >
                {r.label}
              </Link>
            ))}
          </div>
        </div>
        <p className="text-stone-subtle text-xs mb-4">
          {rangeClicks.length} outbound affiliate clicks in the last {rangeDays} days
          {rangeClicks.length >= 10000 && ' (capped at the 10,000 most recent)'}. The same events are in
          Google Analytics as <code>affiliate_click</code>.
          {!marketplaceAvailable && ' Marketplace breakdown needs migration 040.'}
        </p>
        <div className="grid md:grid-cols-3 gap-4">
          <ClickTable title="Best commercial articles" rows={bestArticles.map(([label, n]) => ({ label, href: label, clicks: n }))} />
          <ClickTable title="By article / page" rows={clicksByPath.map(([label, n]) => ({ label, href: label, clicks: n }))} />
          <ClickTable title="By product" rows={tally(rangeClicks, c => c.product_slug ?? '(unmanaged link)').map(([label, n]) => ({ label, clicks: n }))} />
          <ClickTable title="By category" rows={clicksByCategory(rangeClicks, products, categoryLabels).map(([label, n]) => ({ label, clicks: n }))} />
          {marketplaceAvailable && (
            <ClickTable
              title="By marketplace"
              rows={tally(rangeClicks, c => c.marketplace ?? 'uk').map(([id, n]) => ({ label: AFFILIATE_MARKETPLACE_LABELS[id] ?? id, clicks: n }))}
            />
          )}
          <ClickTable title="By provider" rows={tally(rangeClicks, c => c.provider).map(([id, n]) => ({ label: getAffiliateProvider(id)?.name ?? id, clicks: n }))} />
        </div>
      </div>

      <div className="mt-12">
        <h2 className="font-serif text-lg text-stone mb-1">Monetisation opportunities</h2>
        <p className="text-stone-subtle text-xs mb-4">
          {pagesWithLinks.length} pages carry live affiliate links; {quietPages.length} of them got no clicks
          in the last {rangeDays} days. There is no per-page traffic data in the database, so these are
          placement-without-traction pages — check the page is getting visits (Search Console / GA4) before
          changing the products. Live products placed nowhere are listed above
          ({unplaced.length} right now).
        </p>
        {quietPages.length === 0 ? (
          <p className="text-xs text-stone-subtle">Every monetised page got at least one click in this period.</p>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  {['Page with links, no clicks', 'Live products'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-stone-subtle text-xs font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {quietPages.slice(0, 25).map(p => (
                  <tr key={p.path}>
                    <td className="px-4 py-2.5 text-xs"><a href={p.path} className="text-crimson hover:underline">{p.path}</a></td>
                    <td className="px-4 py-2.5 text-stone text-xs tabular-nums">{p.products}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {quietPages.length > 25 && (
              <p className="px-4 py-3 text-xs text-stone-subtle">…and {quietPages.length - 25} more.</p>
            )}
          </div>
        )}
      </div>

      <div className="mt-12">
        <h2 className="font-serif text-lg text-stone mb-1">Earnings (actuals from Amazon reports)</h2>
        <p className="text-stone-subtle text-xs mb-4">
          Imported from the official Associates earnings reports downloaded from Associates Central.
          These are actual figures as Amazon reported them — LTC never estimates commissions, and no
          estimate is ever shown as earnings. Amounts in different currencies are never added together.
        </p>
        {earningsError ? (
          <div className="card p-4 border-amber-900/40 text-amber-400 text-sm">
            The earnings table is not set up yet — run{' '}
            <code className="mx-1 text-xs">supabase/migrations/042_affiliate_earnings.sql</code>{' '}
            in the Supabase SQL editor, then reload this page to import a report.
          </div>
        ) : (
          <>
            <div className="card p-5 mb-4">
              <EarningsImport />
            </div>
            {earnings.length === 0 ? (
              <p className="text-xs text-stone-subtle">
                No reports imported yet. In Associates Central, download the earnings report CSV for a
                date range, then import it above. Re-importing the same file is safe — rows update in
                place instead of double-counting.
              </p>
            ) : (
              <>
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="card p-5">
                    <h3 className="text-sm font-medium text-stone mb-3">Totals by currency</h3>
                    <ul className="space-y-1.5">
                      {earningsTotals.map(t => (
                        <li key={t.currency} className="flex justify-between gap-3 text-xs">
                          <span className="text-stone-muted">{t.currency} · {t.shipped_items} shipped · {t.clicks} clicks</span>
                          <span className="text-stone tabular-nums">{money(t.earnings, t.currency)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="card p-5">
                    <h3 className="text-sm font-medium text-stone mb-3">By marketplace</h3>
                    <ul className="space-y-1.5">
                      {earningsByMarketplace.map(({ marketplace, totals }) => (
                        <li key={`${marketplace}-${totals.currency}`} className="flex justify-between gap-3 text-xs">
                          <span className="text-stone-muted">{AFFILIATE_MARKETPLACE_LABELS[marketplace] ?? marketplace}</span>
                          <span className="text-stone tabular-nums">{money(totals.earnings, totals.currency)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="card p-5">
                    <h3 className="text-sm font-medium text-stone mb-3">By tracking ID</h3>
                    <ul className="space-y-1.5">
                      {earningsByTrackingId.slice(0, 10).map(({ trackingId, totals }) => (
                        <li key={`${trackingId}-${totals.currency}`} className="flex justify-between gap-3 text-xs">
                          <span className="text-stone-muted font-mono truncate">{trackingId}</span>
                          <span className="text-stone tabular-nums">{money(totals.earnings, totals.currency)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="card overflow-x-auto mt-4">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/[0.06]">
                        {['Month', 'Clicks', 'Ordered', 'Shipped', 'Revenue', 'Earnings'].map(h => (
                          <th key={h} className="text-left px-4 py-3 text-stone-subtle text-xs font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.04]">
                      {earningsByMonth.map(({ month, totals }) => (
                        <tr key={`${month}-${totals.currency}`}>
                          <td className="px-4 py-2.5 text-stone text-xs tabular-nums">{month} ({totals.currency})</td>
                          <td className="px-4 py-2.5 text-stone-muted text-xs tabular-nums">{totals.clicks}</td>
                          <td className="px-4 py-2.5 text-stone-muted text-xs tabular-nums">{totals.ordered_items}</td>
                          <td className="px-4 py-2.5 text-stone-muted text-xs tabular-nums">{totals.shipped_items}</td>
                          <td className="px-4 py-2.5 text-stone-muted text-xs tabular-nums">{money(totals.revenue, totals.currency)}</td>
                          <td className="px-4 py-2.5 text-stone text-xs tabular-nums">{money(totals.earnings, totals.currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-stone-subtle mt-3">
                  Recent imports:{' '}
                  {recentImports.map(i => `${i.filename} (${i.rows} rows, ${i.date})`).join(' · ')}
                </p>
              </>
            )}
          </>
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
