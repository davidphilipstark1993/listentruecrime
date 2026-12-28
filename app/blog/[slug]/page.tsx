import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { MDXRemote } from 'next-mdx-remote/rsc'
import remarkGfm from 'remark-gfm'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { getAllPosts, getAllTags, getPostBySlug, getRelatedPosts, extractTOC, slugifyCategory, tagSlug, MIN_INDEXABLE_TAG_POSTS } from '@/lib/blog'
import { getAuthor } from '@/lib/authors'
import { Breadcrumbs } from '@/components/blog/Breadcrumbs'
import { AuthorBox } from '@/components/blog/AuthorBox'
import { TableOfContents } from '@/components/blog/TableOfContents'
import { FAQ } from '@/components/blog/FAQ'
import { RelatedPosts } from '@/components/blog/RelatedPosts'
import { ShareButtons } from '@/components/blog/ShareButtons'
import { Callout } from '@/components/blog/Callout'
import { PodcastRecommendation } from '@/components/blog/PodcastRecommendation'
import { ArticleImage } from '@/components/blog/ArticleImage'
import Image from 'next/image'
import { WhereToListen } from '@/components/blog/WhereToListen'
import { EpisodeCard } from '@/components/blog/EpisodeCard'
import { PodcastCard } from '@/components/podcasts/podcast-card'
import { Header } from '@/components/layout/header'
import { AdCode } from '@/components/adsense/ad-code'
import { AdUnit } from '@/components/adsense/ad-unit'
import { blogInput } from '@/lib/adsense/content'
import { inContentSlots } from '@/lib/adsense/units'
import { Footer } from '@/components/layout/footer'
import { NewsletterForm } from '@/components/newsletter/newsletter-form'
import { NewsletterBox } from '@/components/newsletter/newsletter-box'
import { insertInlineBox } from '@/lib/newsletter/inline-box'
import { BASE } from '@/lib/seo/config'
import { createAdminClient } from '@/lib/supabase/admin'
import { autolinkPodcasts } from '@/lib/podcast-autolink'
import { disclosedProviders, getAffiliateProductsBySlugs, getAffiliateProductsForPage, getFallbackAffiliateProducts, type PublicAffiliateProduct } from '@/lib/affiliates/queries'
import { extractAffiliateSlugs, needsFallbackBooks, parseSlugList } from '@/lib/affiliates/mdx'
import { AffiliateProductCard } from '@/components/affiliates/affiliate-product-card'
import { FurtherReading } from '@/components/affiliates/further-reading'
import { AdSlot } from '@/components/ads/ad-slot'
import { PROMOTED_GUIDE_CATEGORIES } from '@/lib/ads/placements'
import { AffiliateLink } from '@/components/affiliates/affiliate-link'
import { AffiliateDisclosure } from '@/components/affiliates/affiliate-disclosure'
import { AudibleBanner } from '@/components/affiliates/audible-banner'
import { ContextualShopStrip } from '@/components/shop/contextual-shop-strip'
import { PromotePodcastBanner } from '@/components/promotion/promote-podcast-banner'

const AUDIBLE_INLINE_TAG = '<AudibleInline />'
const AD_TOP_TAG = '<AdTopInline />'
const AD_MID_TAG = '<AdMidInline />'

function slugifyText(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function getHeadingText(children: ReactNode): string {
  if (typeof children === 'string') return children
  if (Array.isArray(children)) return children.map(getHeadingText).join('')
  return ''
}

const MDX_COMPONENTS = {
  Callout,
  ArticleImage,
  PodcastRecommendation,
  WhereToListen,
  EpisodeCard,
  h2: ({ children }: { children?: ReactNode }) => {
    const id = slugifyText(getHeadingText(children))
    return <h2 id={id} className="scroll-mt-24">{children}</h2>
  },
  h3: ({ children }: { children?: ReactNode }) => {
    const id = slugifyText(getHeadingText(children))
    return <h3 id={id} className="scroll-mt-24">{children}</h3>
  },
  // Wide markdown tables scroll inside the article on small screens instead of
  // widening the page.
  table: ({ children }: { children?: ReactNode }) => (
    <div className="overflow-x-auto">
      <table>{children}</table>
    </div>
  ),
  a: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
    if (href?.startsWith('/')) {
      return <Link href={href} {...props}>{children}</Link>
    }
    return <a href={href} target="_blank" rel="noopener noreferrer" {...props}>{children}</a>
  },
}

// Affiliate components available in MDX, bound to the live products this
// article references. Unknown, inactive or URL-less products render nothing.
//   <AffiliateProduct slug="..." />            a single product card
//   <AffiliateProduct slug="..." variant="link">text</AffiliateProduct>
//   <FurtherReading slugs="a, b" note="..." />  a short related-reading list
function makeAffiliateMdxComponents(products: Map<string, PublicAffiliateProduct>) {
  function FurtherReadingMdx({ slugs, heading, note }: { slugs: string; heading?: string; note?: string }) {
    const items = parseSlugList(slugs).map(s => products.get(s)).filter((p): p is PublicAffiliateProduct => Boolean(p))
    return <FurtherReading products={items} placement="article-further-reading" heading={heading} note={note} />
  }
  return { AffiliateProduct: makeAffiliateProduct(products), FurtherReading: FurtherReadingMdx }
}

function makeAffiliateProduct(products: Map<string, PublicAffiliateProduct>) {
  return function AffiliateProduct({ slug, variant = 'card', label, children }: { slug: string; variant?: 'card' | 'link'; label?: string; children?: ReactNode }) {
    const product = products.get(slug)
    if (!product) return null
    if (variant === 'link') {
      return (
        <AffiliateLink provider={product.provider} href={product.affiliate_url} product={product.slug} placement="article-inline-link" variant="text" className="text-[length:inherit]">
          {children ?? product.link_text ?? undefined}
        </AffiliateLink>
      )
    }
    return <AffiliateProductCard product={product} placement="article-inline" label={label} />
  }
}

// Daily, so a change of ad status reaches the page without a deploy. Admin changes apply at once.
export const revalidate = 86400

export async function generateStaticParams() {
  return getAllPosts().map(p => ({ slug: p.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const post = getPostBySlug(slug)
  if (!post) return {}

  const author = getAuthor(post.author ?? 'david-stark')
  const ogParams = new URLSearchParams({ title: post.title })
  ogParams.set('sub', post.category)
  // Posts with cover art share it; everything else keeps the generated title card.
  const ogImage = post.image ? `${BASE}${post.image}` : `${BASE}/og?${ogParams.toString()}`

  // seoTitle is the complete <title> (it bypasses the site-wide " | ListenTrueCrime" template).
  const pageTitle = post.seoTitle ?? post.title

  return {
    title: post.seoTitle ? { absolute: post.seoTitle } : post.title,
    description: post.description,
    alternates: { canonical: `${BASE}/blog/${post.slug}` },
    openGraph: {
      title: pageTitle,
      description: post.description,
      url: `${BASE}/blog/${post.slug}`,
      type: 'article',
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      authors: [`${BASE}/authors/${author.slug}`],
      tags: post.tags,
      images: [post.image ? { url: ogImage, width: 1600, height: 900, alt: post.imageAlt ?? post.title } : { url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description,
      images: [ogImage],
      creator: author.twitter,
    },
  }
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = getPostBySlug(slug)
  if (!post) notFound()

  const author = getAuthor(post.author ?? 'david-stark')
  const related = getRelatedPosts(post, 3)
  const indexableTags = new Set(getAllTags().filter(t => t.count >= MIN_INDEXABLE_TAG_POSTS).map(t => t.slug))
  const toc = extractTOC(post.content)
  const postUrl = `${BASE}/blog/${slug}`

  // Fetch related podcasts and all podcast titles for auto-linking
  const supabase = createAdminClient()
  const [relatedPodcastsRes, allPodcastTitlesRes, inlineAffiliates, pageAffiliates] = await Promise.all([
    post.relatedPodcasts?.length
      ? supabase
          .from('podcasts')
          .select('*, rating_stats:podcast_rating_stats(*)')
          .in('slug', post.relatedPodcasts)
          .eq('is_published', true)
      : Promise.resolve({ data: [] }),
    supabase.from('podcasts').select('slug, title').eq('is_published', true),
    getAffiliateProductsBySlugs(extractAffiliateSlugs(post.content)),
    getAffiliateProductsForPage('blog', slug),
  ])

  // Products placed inline in the MDX aren't repeated in the end-of-article section
  let sectionAffiliates = pageAffiliates.products.filter(p => !inlineAffiliates.has(p.slug))
  // Articles with no books of their own get a few featured ones at the end.
  // The inline Audible membership box (a subscription, not a book) doesn't
  // count as the article having books.
  // Always the UK links: this page is statically cached for everyone, so it
  // can't read the visitor's country. AffiliateLink swaps in an Amazon.com
  // link in US browsers instead (see components/affiliates/affiliate-link.tsx).
  const fallbackAffiliates = needsFallbackBooks(inlineAffiliates.values(), sectionAffiliates.length)
  if (fallbackAffiliates) sectionAffiliates = await getFallbackAffiliateProducts('uk', 3, inlineAffiliates.keys())
  const affiliateProviders = disclosedProviders([...Array.from(inlineAffiliates.values()), ...sectionAffiliates])

  const relatedPodcastData = relatedPodcastsRes.data ?? []
  const allTitles = (allPodcastTitlesRes.data ?? []) as Array<{ slug: string; title: string }>

  // Pre-process MDX content to auto-link podcast names
  const linkedContent = autolinkPodcasts(post.content, allTitles)
  // Mid-article newsletter box, about a third of the way down (rendered by NewsletterInline below)
  const withNewsletter = insertInlineBox(linkedContent)
  const NewsletterInline = () => <NewsletterBox source="blog-post-inline" {...post.newsletterPitch} className="my-10" />
  // Audible free-trial card a little past halfway (hidden when its env links are unset).
  // Posts too short to place it fall back to a card straight after the article.
  const withAudible = insertInlineBox(withNewsletter, { target: 0.6, tag: AUDIBLE_INLINE_TAG })
  const audiblePlacedInline = withAudible !== withNewsletter
  const AudibleInline = () => <AudibleBanner placement="blog-mid-article" className="my-10" />
  // Two AdSense units on ad-eligible articles: after the opening section, and about halfway.
  // Placed last, so they never move the boxes above or sit right after one.
  const adSlots = await inContentSlots(`/blog/${post.slug}`, blogInput(post).text)
  const withTopAd = adSlots.top ? insertInlineBox(withAudible, { target: 0, tag: AD_TOP_TAG }) : withAudible
  const articleContent = adSlots.mid ? insertInlineBox(withTopAd, { target: 0.5, tag: AD_MID_TAG }) : withTopAd
  const AdTopInline = () => (adSlots.top ? <AdUnit slot={adSlots.top} /> : null)
  const AdMidInline = () => (adSlots.mid ? <AdUnit slot={adSlots.mid} /> : null)

  // Same branded OG image generateMetadata() builds for openGraph.images —
  // recomputed here since Article/BlogPosting rich results require `image`.
  const schemaImageParams = new URLSearchParams({ title: post.title })
  schemaImageParams.set('sub', post.category)
  const schemaImage = post.image ? `${BASE}${post.image}` : `${BASE}/og?${schemaImageParams.toString()}`

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    image: schemaImage,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    url: postUrl,
    author: {
      '@type': 'Person',
      name: author.name,
      jobTitle: author.role,
      url: `${BASE}/authors/${author.slug}`,
    },
    publisher: {
      '@type': 'Organization',
      name: 'ListenTrueCrime',
      url: BASE,
      logo: { '@type': 'ImageObject', url: `${BASE}/icon.png`, width: 1254, height: 1254 },
    },
    keywords: post.tags.join(', '),
    articleSection: post.category,
    wordCount: post.wordCount,
  }

  // Reading-list articles (frontmatter `books`) also describe their books
  const booksSchema = post.books?.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: post.title,
        url: postUrl,
        itemListElement: post.books.map((b, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'Book',
            name: b.title,
            // "A and B" / "A, B and C" → one Person per author
            author: b.author.split(/,\s*|\s+and\s+/).filter(Boolean).map(name => ({ '@type': 'Person', name })),
          },
        })),
      }
    : null

  // Podcast-list articles describe the shows they recommend. Explicit
  // frontmatter `podcasts` (name + url) wins; otherwise a guide marked
  // `podcastList` lists its relatedPodcasts, in order, skipping unpublished ones.
  const listedPodcasts: { name: string; url: string }[] = post.podcasts?.length
    ? post.podcasts.map(p => ({ name: p.name, url: p.url }))
    : post.podcastList
      ? (post.relatedPodcasts ?? [])
          .map(s => relatedPodcastData.find((p: { slug: string }) => p.slug === s) as { slug: string; title: string } | undefined)
          .filter((p): p is { slug: string; title: string } => Boolean(p))
          .map(p => ({ name: p.title, url: `${BASE}/podcasts/${p.slug}` }))
      : []
  const podcastsSchema = listedPodcasts.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: post.title,
        url: postUrl,
        numberOfItems: listedPodcasts.length,
        itemListElement: listedPodcasts.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: { '@type': 'PodcastSeries', name: p.name, url: p.url },
        })),
      }
    : null

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      {podcastsSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(podcastsSchema) }}
        />
      )}
      {booksSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(booksSchema) }}
        />
      )}
      <AdCode path={`/blog/${post.slug}`} text={blogInput(post).text} />
      <Header />
      <main id="main-content" className="min-h-screen bg-ink-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 pb-16 sm:pb-20">
          {/* minmax(0,1fr): a wide table or long URL in the article can't widen
              the column past the viewport (grid items default to min-width:auto). */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-12">
            {/* Article — capped at a ~70-character measure for comfortable reading */}
            <article className="min-w-0 max-w-[42rem]">
              <Breadcrumbs
                items={[
                  { label: 'Home', href: '/' },
                  { label: 'Blog', href: '/blog' },
                  { label: post.category, href: `/blog/category/${post.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` },
                  { label: post.title },
                ]}
              />

              <header className="mt-4 sm:mt-6 mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <Link
                    href={`/blog/category/${post.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                    className="text-2xs font-semibold uppercase tracking-widest text-crimson hover:text-crimson/80 transition-colors"
                  >
                    {post.category}
                  </Link>
                  {post.affiliatePage && affiliateProviders.length > 0 && (
                    // Wholly/mostly affiliate page (e.g. a buying guide):
                    // ASA/CAP requires the commercial nature to be obvious
                    // upfront, in the title area — not just in the
                    // disclosure below. See AFFILIATES.md.
                    <span className="text-2xs font-semibold uppercase tracking-widest bg-white/10 text-stone px-2 py-0.5 rounded-full">
                      Ad
                    </span>
                  )}
                </div>
                <h1 className="text-[1.75rem] sm:text-3xl lg:text-4xl font-serif font-bold text-stone leading-tight mb-4 break-words">
                  {post.title}
                </h1>
                <p className="text-base text-stone-muted leading-relaxed max-w-2xl mb-5">
                  {post.description}
                </p>
                <AuthorBox
                  date={post.date}
                  updated={post.updated}
                  readingTime={post.readingTime}
                  authorSlug={post.author}
                />
                {affiliateProviders.length > 0 && (
                  <AffiliateDisclosure providers={affiliateProviders} className="mt-4" />
                )}
              </header>

              {post.image && (
                <figure className="mb-8">
                  <Image
                    src={post.image}
                    alt={post.imageAlt ?? ''}
                    width={1600}
                    height={900}
                    priority
                    sizes="(min-width: 1024px) 760px, 100vw"
                    className="w-full h-auto rounded-xl border border-white/[0.07]"
                  />
                </figure>
              )}

              {/* Tags */}
              {post.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-8">
                  {post.tags.map(tag => {
                    // Only tags with enough posts to be indexed get a link: the
                    // rest are noindexed one- or two-post lists, and linking them
                    // from every article fills the crawl with excluded URLs.
                    const slug = tagSlug(tag)
                    const cls = 'inline-flex items-center min-h-[44px] sm:min-h-[36px] text-xs px-3 rounded-full border border-white/[0.08] text-stone-subtle'
                    return indexableTags.has(slug) ? (
                      <Link key={tag} href={`/blog/tag/${slug}`} className={`${cls} hover:text-stone hover:border-white/[0.15] transition-all`}>
                        {tag}
                      </Link>
                    ) : (
                      <span key={tag} className={cls}>{tag}</span>
                    )
                  })}
                </div>
              )}

              {/* Mobile TOC */}
              {/* Collapsed by default so the article starts on the first screen */}
              {toc.length > 2 && (
                <details className="lg:hidden mb-8 group rounded-xl border border-white/[0.07] bg-ink-800/60">
                  <summary className="flex items-center justify-between gap-3 min-h-[52px] px-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-sm font-medium text-stone">
                    <span>In this article <span className="text-stone-subtle font-normal">({toc.length} sections)</span></span>
                    <ChevronDown size={16} aria-hidden="true" className="text-stone-subtle transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="px-1 pb-1 [&>nav]:border-0 [&>nav]:bg-transparent [&>nav]:pt-0">
                    <TableOfContents entries={toc} />
                  </div>
                </details>
              )}

              {/* MDX Content */}
              <div className="prose prose-invert prose-base lg:prose-lg max-w-none
                prose-p:leading-[1.7] lg:prose-p:leading-[1.75]
                prose-headings:font-serif prose-headings:text-stone prose-headings:font-semibold
                prose-h2:text-[1.35rem] sm:prose-h2:text-2xl prose-h2:leading-snug prose-h2:mt-10 prose-h2:mb-4 prose-h2:scroll-mt-24
                prose-h3:text-lg sm:prose-h3:text-xl prose-h3:leading-snug prose-h3:mt-7 prose-h3:mb-3 prose-h3:scroll-mt-24
                prose-p:text-stone-muted prose-p:leading-relaxed
                prose-strong:text-stone prose-strong:font-semibold
                prose-a:text-crimson prose-a:underline prose-a:decoration-crimson/40 prose-a:underline-offset-[3px] hover:prose-a:decoration-crimson prose-a:break-words
                prose-ul:text-stone-muted prose-ol:text-stone-muted
                prose-li:leading-relaxed prose-li:my-1.5
                prose-img:rounded-lg prose-img:w-full prose-img:h-auto prose-figcaption:text-sm prose-figcaption:text-stone-subtle
                prose-blockquote:border-l-crimson prose-blockquote:text-stone-subtle prose-blockquote:not-italic
                prose-code:text-crimson prose-code:bg-ink-700 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-xs prose-code:font-normal
                prose-hr:border-white/[0.07]
                prose-table:text-sm prose-thead:text-stone prose-tbody:text-stone-muted
                prose-th:border-white/[0.1] prose-td:border-white/[0.06]">
                <MDXRemote
                  source={articleContent}
                  options={{
                    mdxOptions: {
                      remarkPlugins: [remarkGfm],
                    },
                  }}
                  components={{ ...MDX_COMPONENTS, ...makeAffiliateMdxComponents(inlineAffiliates), NewsletterInline, AudibleInline, AdTopInline, AdMidInline }}
                />
              </div>
              {!audiblePlacedInline && <AudibleBanner placement="blog-after-article" className="my-10" />}

              <FurtherReading
                products={sectionAffiliates}
                placement={fallbackAffiliates ? 'article-end-fallback' : 'article-end'}
                heading={fallbackAffiliates ? 'Further true crime reading' : undefined}
                note={fallbackAffiliates ? null : pageAffiliates.note}
                headingAs="h2"
                className="mt-10"
              />

              {/* Paid podcast promotion: guides only, never case articles or anything about a real victim */}
              {post.crossPromo !== false && PROMOTED_GUIDE_CATEGORIES.includes(post.category) && <AdSlot placement="promoted_guide" className="mt-10" />}

              {/* Cross-promotion (managed in /admin/ads) */}
              {post.crossPromo !== false && (
                <AdSlot placement="article" className="mt-10" fallback={<PromotePodcastBanner location="article" className="mt-10" />} />
              )}

              <ShareButtons title={post.title} url={postUrl} />

              {/* Monthly new-release roundups point to the always-current list (template link, not article copy) */}
              {post.category === 'New Releases' && (
                <p className="mt-10 rounded-xl border border-white/[0.07] bg-ink-800/40 p-5 text-sm text-stone-muted">
                  Want the latest additions as they happen?{' '}
                  <Link href="/new-true-crime-podcasts" className="text-crimson hover:underline">See all new true crime podcasts</Link>, updated automatically.
                </p>
              )}

              {/* FAQs */}
              {post.faqs && post.faqs.length > 0 && <FAQ faqs={post.faqs} />}

              {/* Related podcasts */}
              {relatedPodcastData.length > 0 && (
                <section className="mt-12">
                  <h2 className="font-serif text-xl font-semibold text-stone mb-5">
                    Podcasts mentioned in this article
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                    {relatedPodcastData.map((pod: any) => (
                      <PodcastCard key={pod.slug} podcast={pod} />
                    ))}
                  </div>
                </section>
              )}

              {/* Newsletter */}
              <div className="mt-12 rounded-xl border border-crimson/20 bg-crimson/[0.04] p-5 sm:p-6">
                <p className="text-2xs font-semibold uppercase tracking-widest text-crimson mb-2">
                  Newsletter
                </p>
                <h2 className="text-lg font-serif font-semibold text-stone mb-1">
                  {post.newsletterPitch?.headline ?? 'Your weekly true crime briefing'}
                </h2>
                <p className="text-sm text-stone-muted mb-4">
                  {post.newsletterPitch?.body ?? 'New podcast reviews, hidden gems, and community picks. No filler.'}
                </p>
                <NewsletterForm source="blog-post" buttonLabel={post.newsletterPitch?.button} />
              </div>

              <ContextualShopStrip source="blog" className="mt-12" />

              {/* Related posts */}
              <RelatedPosts posts={related} />
            </article>

            {/* Sidebar */}
            <aside className="hidden lg:block space-y-6 sticky top-24 self-start">
              {toc.length > 2 && <TableOfContents entries={toc} />}

              <div className="rounded-xl border border-white/[0.07] bg-ink-800/40 p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-stone-subtle mb-4">
                  Browse Podcasts
                </p>
                <ul className="space-y-2.5">
                  {[
                    { href: '/best-true-crime-podcasts', label: 'Best True Crime Podcasts' },
                    { href: '/new-true-crime-podcasts', label: 'New True Crime Podcasts' },
                    { href: '/category/cold-cases', label: 'Cold Case Podcasts' },
                    { href: '/category/investigative', label: 'Investigative Podcasts' },
                    { href: '/country/UK', label: 'British True Crime' },
                    { href: '/country/AU', label: 'Australian True Crime' },
                    { href: '/browse', label: 'Browse All' },
                  ].map(link => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-sm text-stone-subtle hover:text-stone transition-colors"
                      >
                        → {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
