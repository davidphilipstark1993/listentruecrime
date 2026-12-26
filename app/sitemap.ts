import type { MetadataRoute } from 'next'
import { createAdminClient } from '@/lib/supabase/admin'
import { CATEGORIES, COUNTRIES, PLATFORMS, PLATFORM_SLUGS } from '@/lib/types/database'
import { getAllPosts, getAllCategories, getAllTags, MIN_INDEXABLE_TAG_POSTS } from '@/lib/blog'
import { getAllCases } from '@/lib/cases'
import { BEST_OF_PAGES } from '@/lib/best-of'
import { getAllAuthors } from '@/lib/authors'
import { BASE } from '@/lib/seo/config'
import { shopEnabled, SHOP_CATEGORIES, SHOP_COLLECTIONS } from '@/lib/shop/config'
import { normalisePath } from '@/lib/redirects'
import { getIndexablePodcastsLike, getListingCounts, MIN_INDEXABLE_COUNTRY_PODCASTS, MIN_INDEXABLE_PLATFORM_PODCASTS } from '@/lib/seo/indexability'

// Regenerate hourly (and on admin saves) so unpublished, redirected and noindexed
// pages leave the sitemap without waiting for the next deploy.
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createAdminClient()
  // lastModified is set only where we hold a real date. Stamping "now" on every
  // listing page each hour made the dates meaningless, and Google only uses
  // lastmod while it is consistently accurate.
  const listingCounts = await getListingCounts()
  const { data: podcasts } = await supabase
    .from('podcasts')
    .select('slug, updated_at, created_at, binge_factor')
    .eq('is_published', true)

  // Redirected and noindexed pages must not be in the sitemap. These columns/tables
  // arrive with migration 018, so they are read separately and tolerate not existing yet.
  const { data: redirectRows } = await supabase.from('redirects').select('from_path')
  const redirected = new Set((redirectRows ?? []).map(r => normalisePath(r.from_path)))
  const { data: noindexRows } = await supabase.from('podcasts').select('slug').eq('noindex', true)
  const noindexed = new Set((noindexRows ?? []).map(r => r.slug))
  const isListed = (path: string) => !redirected.has(path)
  const newestAdded = (podcasts ?? [])
    .filter(p => p.binge_factor != null && p.created_at && !noindexed.has(p.slug))
    .map(p => new Date(p.created_at as string))
    .sort((a, b) => b.getTime() - a.getTime())[0]

  const podcastUrls: MetadataRoute.Sitemap = (podcasts ?? []).filter(p => isListed(`/podcasts/${p.slug}`) && !noindexed.has(p.slug)).map(p => ({
    url: `${BASE}/podcasts/${p.slug}`,
    lastModified: p.updated_at ?? undefined,
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  // /podcasts-like/* is noindex'd except for pages with demand signals — only
  // that subset is listed (see lib/seo/indexability.ts).
  const podcastsLikeUrls: MetadataRoute.Sitemap = (
    await getIndexablePodcastsLike(getAllPosts().map(p => p.slug))
  ).map(slug => ({
    url: `${BASE}/podcasts-like/${slug}`,
    changeFrequency: 'weekly',
    priority: 0.6,
  }))

  // uk-crime / australian-crime canonicalise to their country pages (see app/category/[slug]/page.tsx).
  const categoryUrls: MetadataRoute.Sitemap = CATEGORIES.filter(c => c.slug !== 'uk-crime' && c.slug !== 'australian-crime').map(c => ({
    url: `${BASE}/category/${c.slug}`,
    changeFrequency: 'weekly',
    priority: 0.7,
  }))

  const countryUrls: MetadataRoute.Sitemap = Object.keys(COUNTRIES).filter(code => (listingCounts.countries[code] ?? 0) >= MIN_INDEXABLE_COUNTRY_PODCASTS).map(code => ({
    url: `${BASE}/country/${code}`,
    changeFrequency: 'weekly',
    priority: 0.6,
  }))

  const platformUrls: MetadataRoute.Sitemap = PLATFORMS.filter(p => (listingCounts.platforms[p] ?? 0) >= MIN_INDEXABLE_PLATFORM_PODCASTS).map(p => ({
    url: `${BASE}/platform/${PLATFORM_SLUGS[p] ?? encodeURIComponent(p)}`,
    changeFrequency: 'monthly',
    priority: 0.5,
  }))

  // The other /best lists repeat a /category page, canonicalise to it and are noindexed.
  const bestOfUrls: MetadataRoute.Sitemap = BEST_OF_PAGES.filter(p => !p.canonicalOverride).map(p => ({
    url: `${BASE}/best/${p.slug}`,
    changeFrequency: 'weekly',
    priority: 0.6,
  }))

  const cases = getAllCases()
  const caseUrls: MetadataRoute.Sitemap = cases.map(c => ({
    url: `${BASE}/cases/${c.slug}`,
    changeFrequency: 'monthly',
    priority: 0.7,
  }))

  const blogPosts = getAllPosts()
  const blogCategories = getAllCategories()
  const blogTags = getAllTags().filter(t => t.count >= MIN_INDEXABLE_TAG_POSTS)

  const blogPostUrls: MetadataRoute.Sitemap = blogPosts.map(p => ({
    url: `${BASE}/blog/${p.slug}`,
    lastModified: new Date(p.updated ?? p.date),
    changeFrequency: 'weekly',
    priority: 0.75,
  }))

  const blogCategoryUrls: MetadataRoute.Sitemap = blogCategories.map(c => ({
    url: `${BASE}/blog/category/${c.slug}`,
    changeFrequency: 'weekly',
    priority: 0.6,
  }))

  const blogTagUrls: MetadataRoute.Sitemap = blogTags.map(t => ({
    url: `${BASE}/blog/tag/${t.slug}`,
    changeFrequency: 'weekly',
    priority: 0.5,
  }))

  const authors = getAllAuthors()
  const authorUrls: MetadataRoute.Sitemap = authors.map(a => ({
    url: `${BASE}/authors/${a.slug}`,
    changeFrequency: 'monthly' as const,
    priority: 0.5,
  }))

  const { data: newsletters } = await supabase
    .from('newsletters')
    .select('slug, updated_at')
    .in('status', ['sent', 'archived'])

  const { data: noindexIssueRows } = await supabase.from('newsletters').select('slug').eq('noindex', true)
  const noindexedIssues = new Set((noindexIssueRows ?? []).map(r => r.slug))

  const newsletterUrls: MetadataRoute.Sitemap = (newsletters ?? []).filter(n => !noindexedIssues.has(n.slug)).map(n => ({
    url: `${BASE}/newsletter/${n.slug}`,
    lastModified: n.updated_at ?? undefined,
    changeFrequency: 'weekly',
    priority: 0.75,
  }))

  // Shop URLs are listed only while the shop is enabled (published products only).
  let shopUrls: MetadataRoute.Sitemap = []
  if (shopEnabled()) {
    const { data: shopProducts } = await supabase.from('shop_products').select('slug, updated_at').eq('is_published', true)
    shopUrls = [
      { url: `${BASE}/shop`, changeFrequency: 'weekly', priority: 0.8 },
      ...SHOP_CATEGORIES.map(c => ({ url: `${BASE}/shop/category/${c.slug}`, changeFrequency: 'weekly' as const, priority: 0.7 })),
      ...SHOP_COLLECTIONS.map(c => ({ url: `${BASE}/shop/collection/${c.slug}`, changeFrequency: 'weekly' as const, priority: 0.7 })),
      ...(shopProducts ?? []).map(p => ({ url: `${BASE}/shop/${p.slug}`, changeFrequency: 'weekly' as const, priority: 0.7, lastModified: p.updated_at ?? undefined })),
      { url: `${BASE}/shop/shipping-policy`, changeFrequency: 'yearly', priority: 0.3 },
      { url: `${BASE}/shop/returns-and-refunds`, changeFrequency: 'yearly', priority: 0.3 },
    ]
  }

  return [
    ...shopUrls,
    { url: `${BASE}/cases`, changeFrequency: 'weekly', priority: 0.8 },
    ...caseUrls,
    { url: `${BASE}/badge`, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${BASE}/promote-your-podcast`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/media-kit`, changeFrequency: 'weekly', priority: 0.4 },
    ...authorUrls,
    { url: BASE, changeFrequency: 'daily', priority: 1.0 },
    { url: `${BASE}/browse`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE}/podcasts`, changeFrequency: 'daily', priority: 0.8, lastModified: newestAdded },
    { url: `${BASE}/best-true-crime-podcasts`, changeFrequency: 'weekly', priority: 0.95 },
    // Fed by created_at: lastmod is the date the newest scored show was added.
    { url: `${BASE}/new-true-crime-podcasts`, changeFrequency: 'daily', priority: 0.9, lastModified: newestAdded },
    { url: `${BASE}/how-we-review`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${BASE}/editors-choice`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE}/blog`, changeFrequency: 'daily', priority: 0.85 },
    { url: `${BASE}/bookshop`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${BASE}/bookshop/books`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE}/bookshop/audiobooks`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE}/bookshop/games`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE}/bookshop/gifts`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE}/bookshop/listening`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${BASE}/true-crime-documentaries`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${BASE}/newsletter`, changeFrequency: 'daily', priority: 0.85 },
    { url: `${BASE}/subscribe`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE}/about`, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${BASE}/contact`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${BASE}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${BASE}/cookies`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${BASE}/affiliate-disclosure`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${BASE}/editorial-policy`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${BASE}/corrections`, changeFrequency: 'monthly', priority: 0.2 },
    { url: `${BASE}/terms`, changeFrequency: 'yearly', priority: 0.3 },
    ...podcastUrls,
    ...podcastsLikeUrls,
    ...categoryUrls,
    ...countryUrls,
    ...bestOfUrls,
    ...platformUrls,
    ...blogPostUrls,
    ...blogCategoryUrls,
    ...blogTagUrls,
    ...newsletterUrls,
  ]
}
