import { notFound, permanentRedirect } from 'next/navigation'
import { PODCAST_SLUG_ALIASES } from '@/lib/seo/slug-aliases'
import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import { Star, Headphones, ArrowRight, ChevronDown, ChevronUp, Users, Mic, Play, Globe } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { RatingWidget } from '@/components/podcasts/rating-widget'
import { HelpfulWidget } from '@/components/podcasts/helpful-widget'
import { ReviewForm } from '@/components/podcasts/review-form'
import { PodcastCard } from '@/components/podcasts/podcast-card'
import { NewsletterForm } from '@/components/newsletter/newsletter-form'
import { NewsletterBox } from '@/components/newsletter/newsletter-box'
import { buildBreadcrumbSchema } from '@/lib/seo/content'
import { countryDisplayName } from '@/lib/country-names'
import { listenLinks, websiteLink } from '@/lib/platform-urls'
import { listenActionSchema } from '@/lib/seo/listen-action'
import { buildPodcastMeta } from '@/lib/seo/podcast-meta'
import { getPodcastPersonSchema } from '@/lib/seo/podcast-analysis'
import { getFeedFacts } from '@/lib/podcast-facts/queries'
import { formatFactDate, quickFacts, specificStart, specificVerdict } from '@/lib/podcast-facts/display'
import { getAssessment } from '@/content/podcasts/assessments'
import { Assessment } from '@/components/podcasts/assessment'
import { getGuide } from '@/content/podcasts/guides'
import { Guide } from '@/components/podcasts/guide'
import { AdCode } from '@/components/adsense/ad-code'
import { AdUnit } from '@/components/adsense/ad-unit'
import { inContentSlots } from '@/lib/adsense/units'
import { distinctDescription, distinctSummary, podcastInput } from '@/lib/adsense/content'
import { getAuthor } from '@/lib/authors'
import { BASE } from '@/lib/seo/config'
import { countryFlag, formatRelativeDate, scoreBg, cn, stripHtml } from '@/lib/utils'
import { COUNTRIES, CATEGORIES, CATEGORY_TO_CASE_TYPES } from '@/lib/types/database'
import type { Podcast, RatingStats } from '@/lib/types/database'
import { getCasesForPodcast } from '@/lib/cases'
import { getAllPosts, getGuidesForPodcastPage } from '@/lib/blog'
import { podcastsLikeHref } from '@/lib/seo/indexability'
import { rankSimilar } from '@/lib/seo/similar'
import { podcastRatingSchema } from '@/lib/seo/podcast-rating-schema'
import { getAffiliateProductsForPage } from '@/lib/affiliates/queries'
import { FurtherReading } from '@/components/affiliates/further-reading'
import { AudibleBanner } from '@/components/affiliates/audible-banner'
import { TrackedLink } from '@/components/promotion/analytics'
import { PROMOTE_PATH } from '@/lib/promotion/packages'
import { AdSlot } from '@/components/ads/ad-slot'
import { ContextualShopStrip } from '@/components/shop/contextual-shop-strip'
import { ratingStatsOf } from '@/lib/rating-stats'
import { getProfileExtras } from '@/lib/seo/podcast-profile-extras'
import { PromotePodcastBanner } from '@/components/promotion/promote-podcast-banner'

interface Props {
  params: Promise<{ slug: string }>
}

type PodcastWithStats = Podcast & { rating_stats: RatingStats | null }

async function getPodcast(slug: string) {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('podcasts')
    .select(`*, rating_stats:podcast_rating_stats(*), review_count:podcast_review_counts(review_count)`)
    .eq('slug', slug)
    .eq('is_published', true)
    .single()
  // A failed query (e.g. a broken view embed) would otherwise surface only as
  // a silent 404. PGRST116 is "no rows" — a genuinely unknown slug.
  if (error && error.code !== 'PGRST116') console.error(`getPodcast(${slug}) failed:`, error.message)
  if (!data) return data
  // Imported feed copy sometimes carries raw markup (<p>, &nbsp;) that must
  // never reach a reader — clean it once here rather than at every call site
  // that reads .description / .short_description below.
  return {
    ...data,
    description: data.description ? stripHtml(data.description) : data.description,
    short_description: data.short_description ? stripHtml(data.short_description) : data.short_description,
  }
}

async function getReviews(podcastId: string) {
  const supabase = createAdminClient()
  const { data } = await supabase
    .from('reviews')
    .select(`*, profile:profiles(username, avatar_url)`)
    .eq('podcast_id', podcastId)
    .eq('approved', true)
    .order('created_at', { ascending: false })
    .limit(20)
  return data ?? []
}

async function getSimilarPodcasts(podcast: any): Promise<PodcastWithStats[]> {
  const supabase = createAdminClient()
  const results: PodcastWithStats[] = []
  const seen = new Set<string>([podcast.slug])

  // Direct recommendations from if_you_liked_this
  if (podcast.if_you_liked_this?.length) {
    const { data } = await supabase
      .from('podcasts')
      .select(`*, rating_stats:podcast_rating_stats(*)`)
      .in('slug', podcast.if_you_liked_this)
      .eq('is_published', true)
      .limit(4)
    if (data) {
      for (const p of data as PodcastWithStats[]) {
        if (!seen.has(p.slug)) { results.push(p); seen.add(p.slug) }
      }
    }
  }

  // Same case types to fill up to 6. Candidates are ranked on facets first
  // (lib/seo/similar.ts) and only the chosen rows are loaded in full.
  if (results.length < 6 && podcast.case_types?.length) {
    const { data: candidates } = await supabase
      .from('podcasts')
      .select('slug, case_types, country, format_type')
      .overlaps('case_types', podcast.case_types)
      .eq('is_published', true)
      .neq('slug', podcast.slug)
      .limit(1000)
    const picks = rankSimilar(podcast, candidates ?? [])
      .map(c => c.slug)
      .filter(slug => !seen.has(slug))
      .slice(0, 6 - results.length)
    if (picks.length) {
      const { data } = await supabase
        .from('podcasts')
        .select(`*, rating_stats:podcast_rating_stats(*)`)
        .in('slug', picks)
        .eq('is_published', true)
      const bySlug = new Map(((data ?? []) as PodcastWithStats[]).map(p => [p.slug, p]))
      for (const slug of picks) {
        const p = bySlug.get(slug)
        if (p) { results.push(p); seen.add(slug) }
      }
    }
  }

  return results.slice(0, 6)
}

// Derive categories this podcast belongs to
function getPodcastCategories(podcast: any) {
  const cats: typeof CATEGORIES = []
  for (const cat of CATEGORIES) {
    const caseTypes = CATEGORY_TO_CASE_TYPES[cat.slug] ?? []
    if (cat.slug === 'uk-crime' && podcast.country === 'UK') cats.push(cat)
    else if (cat.slug === 'australian-crime' && podcast.country === 'AU') cats.push(cat)
    // 'binge-worthy' membership came from the editorial binge score, so it is not asserted on the page
    else if (caseTypes.length > 0 && podcast.case_types?.some((t: string) => caseTypes.includes(t))) cats.push(cat)
  }
  return cats
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const podcast = await getPodcast(slug)
  if (!podcast) return {}

  const meta = buildPodcastMeta(podcast, slug, BASE)

  // No verdict or score in the share image: those are only shown on the page
  // when an editor has entered them.
  const ogParams = new URLSearchParams({ title: podcast.title })
  ogParams.set('sub', podcast.case_types?.slice(0, 2).join(' · ') ?? 'True Crime Podcast')
  const brandedOg = `${BASE}/og?${ogParams.toString()}`

  return {
    title: meta.title,
    description: meta.description,
    ...(meta.robots && { robots: meta.robots }),
    openGraph: {
      type: 'website',
      title: meta.ogTitle,
      description: meta.ogDescription,
      // Use podcast cover art when available, otherwise fall back to branded OG
      images: podcast.image_url
        ? [{ url: podcast.image_url, width: 1400, height: 1400, alt: podcast.title }]
        : [{ url: brandedOg, width: 1200, height: 630, alt: podcast.title }],
      url: meta.canonical,
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.ogTitle,
      description: meta.ogDescription,
      images: podcast.image_url ? [podcast.image_url] : [brandedOg],
    },
    alternates: { canonical: meta.canonical },
  }
}

const RatingBar = ({ label, value }: { label: string; value: number | null }) => (
  <div className="flex items-center gap-3">
    <span className="text-xs text-stone-muted w-28 sm:w-32 shrink-0">{label}</span>
    <div className="flex-1 h-1.5 bg-ink-700 rounded-full overflow-hidden">
      <div
        className="h-full bg-gradient-to-r from-crimson to-gold rounded-full transition-all duration-700"
        style={{ width: value ? `${value * 10}%` : '0%' }}
      />
    </div>
    <span className="text-xs text-stone-muted w-6 text-right tabular-nums">
      {value ? value.toFixed(1) : '—'}
    </span>
  </div>
)

export default async function PodcastPage({ params }: Props) {
  const { slug } = await params
  const podcast = await getPodcast(slug)
  if (!podcast) {
    if (PODCAST_SLUG_ALIASES[slug]) permanentRedirect(`/podcasts/${PODCAST_SLUG_ALIASES[slug]}`)
    notFound()
  }
  const likeHref = podcastsLikeHref(podcast.slug, getAllPosts().map(p => p.slug))

  const [reviews, similar, affiliateProducts, feed] = await Promise.all([
    getReviews(podcast.id),
    getSimilarPodcasts(podcast),
    getAffiliateProductsForPage('podcast', slug),
    getFeedFacts(podcast.id),
  ])
  const podcastCategories = getPodcastCategories(podcast)
  const extras = getProfileExtras(slug)
  const whoIsItFor = extras?.whoFor ?? []
  const assessment = getAssessment(slug)
  // Research-based guide, shown only where there is no full assessment.
  const guide = assessment ? null : getGuide(slug)
  // An editorial score is only shown where the editor has listened. Older scores were set
  // without a listening record, so they are not shown as ours (Phase 2, December 2026).
  const listened = assessment?.basis === 'listened'
  const editorRating = listened && !podcast.rating_is_provisional ? podcast.rating : null
  const copied = feed?.copied_fields ?? []
  // A field that repeats the makers' own blurb is quoted and credited, never shown as ours.
  const summary = copied.includes('newsletter_worthy_summary') ? null : distinctSummary(podcast)
  const description = distinctDescription(podcast)
  const descriptionCopied = copied.includes('description')
  const verdict = specificVerdict(podcast.quick_verdict)
  const startWith = assessment || guide ? null : specificStart(podcast.best_episode_to_start)
  const relatedCases = getCasesForPodcast(slug)
  const guides = getGuidesForPodcastPage(slug, podcast.case_types)
  const stats = ratingStatsOf(podcast.rating_stats)
  const overallScore = stats?.avg_overall
  // Only platforms with an editor-entered URL count as available
  const countryName = countryDisplayName(podcast)
  const listenOn = listenLinks(podcast.platforms, podcast.platform_urls)
  // The show's own website, shown beside the listening links. Not a listening
  // platform, so it stays out of the ListenAction schema below.
  const website = websiteLink(podcast.website_url)
  const listenAction = listenActionSchema(listenOn)
  const personSchema = getPodcastPersonSchema(podcast)

  // Hand-written questions only (lib/seo/podcast-profile-extras.ts). Generated ones repeated
  // the page's own description on every profile, so they were removed in December 2026.
  const faqs = extras?.faqs ?? []
  const facts = quickFacts(podcast, feed, countryName)

  const ratingCount = stats?.rating_count ?? 0

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'PodcastSeries',
    name: podcast.title,
    description: podcast.description,
    image: podcast.image_url,
    url: `${BASE}/podcasts/${slug}`,
    inLanguage: 'en',
    // When the show began, from its feed; never the date we listed it.
    ...(feed?.first_episode_on && { datePublished: feed.first_episode_on }),
    dateModified: podcast.updated_at?.split('T')[0],
    ...(podcast.case_types?.length && { genre: podcast.case_types }),
    ...(countryName && { countryOfOrigin: { '@type': 'Country', name: countryName } }),
    // ListenAction targets are the real, editor-entered listen URLs only
    ...(listenAction && { potentialAction: listenAction }),
    // aggregateRating (community) and the editor's review, nested; see lib/seo/podcast-rating-schema.ts
    ...podcastRatingSchema(
      { ...podcast, avg_overall: overallScore ?? null, rating_count: ratingCount, listened },
      { name: getAuthor('david-stark').name, url: `${BASE}/authors/david-stark` },
    ),
  }

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', url: BASE },
    { name: 'Browse', url: `${BASE}/browse` },
    { name: podcast.title, url: `${BASE}/podcasts/${slug}` },
  ])

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: { '@type': 'Answer', text: faq.a },
    })),
  }

  const adText = podcastInput(podcast, { assessment, guide: guide ?? undefined, extras: extras ?? undefined, copied }).text
  const adSlots = await inContentSlots(`/podcasts/${slug}`, adText)

  return (
    <>
      {/* No PodcastSeries markup for a profile that is about a TV show with no podcast feed */}
      {!extras?.notAPodcast && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      {faqs.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />}
      {personSchema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }} />}

      <AdCode path={`/podcasts/${slug}`} text={adText} />
      <Header />

      <main id="main-content" className="pt-16">
        {/* ═══ HERO ═══ */}
        <div className="relative">
          <div className="absolute inset-0 h-72 bg-gradient-to-b from-ink-800 to-ink-950" />
          {podcast.image_url && (
            <div className="absolute inset-0 h-72 opacity-10">
              <Image src={podcast.image_url} alt="" fill className="object-cover" sizes="640px" quality={20} />
            </div>
          )}
          <div className="absolute inset-0 h-72 bg-gradient-to-b from-transparent via-ink-950/50 to-ink-950" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-10 pb-0">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-stone-subtle mb-4 sm:mb-6 min-w-0">
              <Link href="/" className="py-2 hover:text-stone transition-colors">Home</Link>
              <span aria-hidden="true">/</span>
              <Link href="/browse" className="py-2 hover:text-stone transition-colors">Browse</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page" className="text-stone-muted truncate min-w-0">{podcast.title}</span>
            </nav>

            {/* Phones: artwork beside the title (no wasted row), then tags and
                the rest full width. From sm: artwork in its own column with
                tags, title and details stacked beside it, as before. */}
            <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[10rem_minmax(0,1fr)] gap-x-4 sm:gap-x-8 items-start">
              {/* Cover */}
              <div className="relative col-start-1 row-start-1 sm:row-span-3 w-[5.5rem] h-[5.5rem] sm:w-40 sm:h-40 rounded-xl overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.5)] bg-ink-700">
                {podcast.image_url ? (
                  <Image src={podcast.image_url} alt={`${podcast.title} podcast artwork`} fill className="object-cover" priority sizes="(max-width: 640px) 88px, 160px" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Headphones size={32} aria-hidden="true" className="text-ink-500" />
                  </div>
                )}
              </div>

              {/* Tags */}
              <div className="col-span-2 row-start-2 sm:col-span-1 sm:col-start-2 sm:row-start-1 flex flex-wrap gap-1.5 mt-4 sm:mt-2 sm:mb-3">
                {podcast.country && countryName && (
                  <span className="tag">
                    {countryFlag(podcast.country)} {countryName}
                  </span>
                )}
                {podcast.case_types?.map((t: string) => <span key={t} className="tag">{t}</span>)}
              </div>

              {/* Title */}
              <div className="col-start-2 row-start-1 sm:row-start-2 self-center sm:self-start min-w-0">
                <h1 className="heading-display text-[1.75rem] leading-tight sm:text-4xl mb-1 sm:mb-2 break-words">{podcast.title}</h1>
                <p className="text-stone-subtle text-sm">
                  {extras?.subtitle ?? 'True crime podcast profile'}
                </p>
              </div>

              {/* Details */}
              <div className="col-span-2 row-start-3 sm:col-span-1 sm:col-start-2 min-w-0">
                {/* Short description: the hand-written intro when there is one, else the listing's own summary */}
                {(extras?.intro || podcast.short_description) && (
                  <p className="text-stone-muted text-[15px] sm:text-base leading-relaxed mt-3 max-w-2xl">{extras?.intro ?? podcast.short_description}</p>
                )}
                {/* Score row — editorial rating, Binge Factor, community score, verdict */}
                <div className="flex items-center gap-x-4 gap-y-2.5 flex-wrap mt-4">
                  {editorRating != null && (
                    <div className="flex items-center gap-2">
                      <span className={cn('score-badge text-sm', scoreBg(editorRating))}>
                        {Number(editorRating).toFixed(1)}
                      </span>
                      <span className="text-stone-subtle text-xs">Editorial rating</span>
                    </div>
                  )}
                  {podcast.binge_factor != null && (
                    <div className="flex items-center gap-2">
                      <span className="score-badge text-sm bg-gold-faint text-gold-light border border-gold/30">
                        {Number(podcast.binge_factor).toFixed(0)}
                      </span>
                      <span className="text-stone-subtle text-xs">
                        <Link href="/how-we-review" className="hover:text-stone underline decoration-white/20 underline-offset-2">Binge Factor</Link> /10, our estimate
                      </span>
                    </div>
                  )}
                  {overallScore && (
                    <div className="flex items-center gap-2">
                      <span className={cn('score-badge text-sm', scoreBg(overallScore))}>
                        {overallScore.toFixed(1)}
                      </span>
                      <div className="hidden min-[400px]:flex" aria-hidden="true">
                        {[...Array(10)].map((_, i) => (
                          <Star
                            key={i}
                            size={12}
                            className={i < Math.round(overallScore) ? 'text-gold-light' : 'text-ink-500'}
                            fill={i < Math.round(overallScore) ? 'currentColor' : 'none'}
                          />
                        ))}
                      </div>
                      <span className="text-stone-subtle text-xs">
                        <span className="sr-only">Community score out of 10, from </span>({stats?.rating_count} rating{stats?.rating_count === 1 ? '' : 's'})
                      </span>
                    </div>
                  )}
                  {verdict && (
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-ink-700 text-stone-muted">{verdict}</span>
                  )}
                </div>

                {/* Listen on — the main thing a visitor wants next, so it sits in
                    the hero as full-size buttons (real anchors, only platforms
                    with an entered URL). Two-up on phones, inline from sm. */}
                {(listenOn.length > 0 || website) && (
                  <div className="mt-5">
                    <h2 className="text-2xs text-stone-subtle font-semibold uppercase tracking-widest mb-2">Listen on</h2>
                    <ul className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                      {listenOn.map(l => (
                        <li key={l.name} className="min-w-0">
                          <a
                            href={l.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-2 min-h-[44px] px-2.5 sm:px-4 rounded-lg bg-ink-800 border border-white/10 text-sm font-medium text-stone hover:border-white/25 hover:bg-ink-700 transition-colors"
                          >
                            <Headphones size={15} aria-hidden="true" className="hidden min-[360px]:block text-crimson shrink-0" />
                            <span className="truncate">{l.name}</span>
                            <span className="sr-only">(opens in a new tab)</span>
                          </a>
                        </li>
                      ))}
                      {website && (
                        <li className="min-w-0">
                          <a
                            href={website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-2 min-h-[44px] px-2.5 sm:px-4 rounded-lg bg-ink-800 border border-white/10 text-sm font-medium text-stone hover:border-white/25 hover:bg-ink-700 transition-colors"
                          >
                            <Globe size={15} aria-hidden="true" className="hidden min-[360px]:block text-crimson shrink-0" />
                            <span className="truncate">Website</span>
                            <span className="sr-only">(opens in a new tab)</span>
                          </a>
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ═══ CONTENT ═══ */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
          {/* One column on phones/tablets (minmax(0,1fr) so wide children can't
              stretch it past the viewport), three from lg. Quick facts is its
              own grid item so it comes straight after the hero on phones while
              still heading the sidebar column on desktop. */}
          <div className="grid grid-cols-1 lg:grid-cols-3 lg:grid-rows-[auto_1fr] gap-8 lg:gap-x-8 lg:gap-y-5">

              {/* Quick facts */}
              <div className="card p-5 lg:col-start-3 lg:row-start-1 self-start min-w-0">
                <h2 className="font-serif text-sm text-stone mb-4 uppercase tracking-wide">Quick facts</h2>
                <dl className="grid grid-cols-2 lg:grid-cols-1 gap-x-4 gap-y-3">
                  {facts.map(item => (
                    <div key={item.label} className="flex flex-col lg:flex-row lg:justify-between gap-0.5 lg:gap-3 min-w-0">
                      <dt className="text-stone-subtle text-xs">{item.label}</dt>
                      <dd className="text-stone text-sm lg:text-xs lg:text-right break-words">{item.value}</dd>
                    </div>
                  ))}
                </dl>
                {feed && (
                  <p className="mt-4 pt-3 border-t border-white/[0.06] text-stone-subtle text-xs leading-relaxed">
                    Read from the show&apos;s own{' '}
                    {feed.feed_url ? <a href={feed.feed_url} target="_blank" rel="nofollow noopener noreferrer" className="underline underline-offset-2 hover:text-stone">podcast feed</a> : 'podcast feed'}
                    {' '}on {formatFactDate(feed.checked_on)}.
                  </p>
                )}
                {!feed && !assessment && (
                  <p className="mt-4 pt-3 border-t border-white/[0.06] text-stone-subtle text-xs leading-relaxed">
                    Not yet checked against the show&apos;s own feed. Spotted a mistake?{' '}
                    <Link href="/corrections" className="underline underline-offset-2 hover:text-stone">Tell us</Link>.
                  </p>
                )}
              </div>

            {/* Main column */}
            <div className="lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:row-span-2 space-y-6 sm:space-y-8 min-w-0">

              {assessment ? (
                <Assessment title={podcast.title} assessment={assessment} />
              ) : guide ? (
                <Guide title={podcast.title} guide={guide} feedUrl={feed?.feed_url} appleUrl={feed?.apple_url} />
              ) : summary && (
                <div className="card p-5 sm:p-6 border-crimson/20 bg-crimson/5">
                  <h2 className="text-2xs text-crimson font-semibold uppercase tracking-widest mb-3">Our short take</h2>
                  <p className="text-stone text-sm sm:text-base leading-relaxed">{summary}</p>
                  <p className="mt-3 pt-3 border-t border-white/[0.06] text-stone-subtle text-xs">
                    Research-based, not a listening review. <Link href="/how-we-review" className="underline underline-offset-2 hover:text-stone">How we assess shows</Link>
                  </p>
                </div>
              )}

              {/* AdSense, ad-eligible pages only: below the opening section */}
              {adSlots.top && <AdUnit slot={adSlots.top} className="my-0" />}

              {/* Who is it for */}
              {whoIsItFor.length > 0 && (
                <div className="card p-5 sm:p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Users size={16} className="text-crimson" />
                    <h2 className="font-serif text-lg text-stone">Who is this podcast for?</h2>
                  </div>
                  <ul className="space-y-2">
                    {whoIsItFor.map((line, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-stone-muted text-sm">
                        <span className="text-crimson mt-0.5 shrink-0">✓</span>
                        {line}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 pt-4 border-t border-white/[0.06]">
                    <Link
                      href={likeHref}
                      className="inline-flex items-center gap-1.5 min-h-[44px] text-crimson text-sm hover:underline"
                    >
                      Find podcasts like {podcast.title} <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              )}

              {podcast.host_name && (
                <div className="card p-5 sm:p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Mic size={15} className="text-crimson" aria-hidden="true" />
                    <h2 className="font-serif text-lg text-stone">Hosted by</h2>
                  </div>
                  <p className="text-stone text-sm font-semibold">{podcast.host_name}</p>
                  {podcast.host_bio && !copied.includes('host_bio') && (
                    <p className="text-stone-muted text-sm leading-relaxed mt-1">{podcast.host_bio}</p>
                  )}
                </div>
              )}

              {description && (
                <div className="card p-5 sm:p-6">
                  <h2 className="font-serif text-lg text-stone mb-3">{descriptionCopied ? 'How the makers describe it' : 'What it covers'}</h2>
                  {descriptionCopied ? (
                    <>
                      <blockquote className="border-l-2 border-white/15 pl-4 text-stone-muted text-sm leading-relaxed">{description}</blockquote>
                      <p className="text-stone-subtle text-xs mt-3">Taken from the show&apos;s own listing, not written by us.</p>
                    </>
                  ) : <p className="text-stone-muted text-sm leading-relaxed">{description}</p>}
                </div>
              )}

              {startWith && (
                <div className="card p-5 sm:p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Play size={15} className="text-crimson" aria-hidden="true" />
                    <h2 className="font-serif text-lg text-stone">Where to start</h2>
                  </div>
                  <p className="text-stone-muted text-sm leading-relaxed">{startWith}</p>
                </div>
              )}

              {/* AdSense: about halfway */}
              {adSlots.mid && <AdUnit slot={adSlots.mid} className="my-0" />}

              {/* Episode titles as published, so readers can judge the subject matter */}
              {feed && feed.recent_episodes.length > 0 && (
                <div className="card p-5 sm:p-6">
                  <h2 className="font-serif text-lg text-stone mb-3">Latest episodes</h2>
                  <ul className="divide-y divide-white/[0.06]">
                    {feed.recent_episodes.map(ep => (
                      <li key={`${ep.title}${ep.date}`} className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4 text-sm">
                        <span className="text-stone break-words min-w-0">{ep.title}</span>
                        <span className="text-stone-subtle text-xs shrink-0">
                          {[ep.date && formatFactDate(ep.date), ep.minutes && `${ep.minutes} min`].filter(Boolean).join(' · ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-stone-subtle text-xs mt-3">Titles from the show&apos;s feed, checked {formatFactDate(feed.checked_on)}.</p>
                </div>
              )}

              {/* Community ratings breakdown */}
              {stats && stats.rating_count > 0 && (
                <div className="card p-5 sm:p-6">
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="font-serif text-lg text-stone">Community ratings</h2>
                    <span className="text-stone-subtle text-xs">{stats.rating_count} rating{stats.rating_count === 1 ? '' : 's'}</span>
                  </div>
                  <div className="space-y-3">
                    <RatingBar label="Storytelling" value={stats.avg_storytelling} />
                    <RatingBar label="Research Quality" value={stats.avg_research} />
                    <RatingBar label="Host Quality" value={stats.avg_host_quality} />
                    <RatingBar label="Production / Audio" value={stats.avg_production} />
                    <RatingBar label="Binge Factor" value={stats.avg_binge_factor} />
                    <RatingBar label="Factual Accuracy" value={stats.avg_factual_accuracy} />
                    <div className="h-px bg-white/[0.06] my-2" />
                    <RatingBar label="Overall Score" value={stats.avg_overall} />
                  </div>
                </div>
              )}

              {/* Inline newsletter signup, between the verdict and the community section */}
              <NewsletterBox source="podcast_page_inline" />

              {/* Rate this — #rate is linked directly from newsletter emails */}
              <div id="rate" className="scroll-mt-24">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 mb-4">
                  <h2 className="font-serif text-xl text-stone">Rate this podcast</h2>
                  <HelpfulWidget podcastSlug={podcast.slug} />
                </div>
                <RatingWidget podcastId={podcast.id} podcastTitle={podcast.title} />
              </div>

              {/* Reviews */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-serif text-xl text-stone">Community reviews</h2>
                  <span className="text-stone-subtle text-xs">{reviews.length} review{reviews.length === 1 ? '' : 's'}</span>
                </div>

                <ReviewForm podcastId={podcast.id} podcastTitle={podcast.title} />

                <div className="mt-4 space-y-3">
                  {reviews.map((review: any) => (
                    <div key={review.id} className="card p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-7 h-7 rounded-full bg-crimson/20 border border-crimson/20 flex items-center justify-center text-crimson text-xs font-semibold shrink-0">
                          {(review.profile?.username?.[0] ?? '?').toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-1.5">
                            <span className="text-stone text-xs font-semibold">{review.profile?.username ?? 'Anonymous'}</span>
                            <span className="text-stone-subtle text-xs">{formatRelativeDate(review.created_at)}</span>
                          </div>
                          <p className="text-stone-muted text-sm leading-relaxed">{review.content}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                  {reviews.length === 0 && (
                    <p className="text-stone-subtle text-sm text-center py-8">
                      No reviews yet. Be the first!
                    </p>
                  )}
                </div>
              </div>

              {/* FAQ Section */}
              {faqs.length > 0 && <div>
                <h2 className="font-serif text-xl text-stone mb-4 sm:mb-5">
                  Frequently Asked Questions about {podcast.title}
                </h2>
                <div className="space-y-3">
                  {faqs.map((faq, i) => (
                    <details key={i} className="card group">
                      <summary className="flex items-center justify-between cursor-pointer list-none gap-4 p-4 sm:p-5 min-h-[56px] [&::-webkit-details-marker]:hidden">
                        <span className="text-stone font-medium text-sm">{faq.q}</span>
                        <ChevronDown size={16} className="text-stone-subtle shrink-0 group-open:hidden" />
                        <ChevronUp size={16} className="text-stone-subtle shrink-0 hidden group-open:block" />
                      </summary>
                      <p className="text-stone-muted text-sm leading-relaxed mx-4 sm:mx-5 mb-4 sm:mb-5 pt-3 border-t border-white/[0.06]">
                        {faq.a}
                      </p>
                    </details>
                  ))}
                </div>
              </div>}
            </div>

            {/* Sidebar */}
            <div className="lg:col-start-3 lg:row-start-2 space-y-5 min-w-0">
              {/* Editorially chosen affiliate products — only when added in /admin/affiliates */}
              <FurtherReading products={affiliateProducts.products} note={affiliateProducts.note} placement="podcast-sidebar" variant="sidebar" headingAs="h3" />

              {/* Audible free trial (hidden unless NEXT_PUBLIC_AUDIBLE_*_URL is set) */}
              <AudibleBanner placement="podcast-sidebar" />

              {/* This podcast's own promotion campaign, if one is running */}
              <AdSlot placement="promoted_profile" podcastId={podcast.id} />

              {/* For the people who make the show */}
              <div className="card p-5">
                <p className="text-2xs text-stone-subtle font-semibold uppercase tracking-widest mb-2">For creators</p>
                <TrackedLink
                  href={`${PROMOTE_PATH}?${new URLSearchParams({ podcast: podcast.slug, utm_source: 'listentruecrime', utm_medium: 'podcast_profile', utm_campaign: 'creator_cta' }).toString()}`}
                  event="promote_cta_click"
                  params={{ location: 'podcast_profile', podcast: podcast.slug }}
                  className="group block text-sm text-stone-muted hover:text-stone leading-relaxed transition-colors"
                >
                  Produce or host {podcast.title}? Feature your show across Listen True Crime and our Sunday newsletter{' '}
                  <span aria-hidden="true" className="text-crimson group-hover:translate-x-0.5 inline-block transition-transform">→</span>
                </TrackedLink>
              </div>

              {/* Site-Wide Sponsor, when there is one */}
              <AdSlot placement="sponsor_podcast" />

              {/* Cross-promotion (managed in /admin/ads) */}
              <AdSlot placement="podcast_review" fallback={<PromotePodcastBanner location="podcast_review" stacked />} />

              {/* Categories this podcast belongs to */}
              {podcastCategories.length > 0 && (
                <div className="card p-5">
                  <h3 className="font-serif text-sm text-stone mb-3 uppercase tracking-wide">Browse category</h3>
                  <div className="space-y-2">
                    {podcastCategories.map(cat => (
                      <Link
                        key={cat.slug}
                        href={`/category/${cat.slug}`}
                        className="flex items-center gap-2 min-h-[44px] lg:min-h-0 lg:py-0.5 text-stone-muted hover:text-stone text-sm lg:text-xs transition-colors"
                      >
                        <span aria-hidden="true">{cat.emoji}</span>
                        <span>{cat.label}</span>
                        <ArrowRight size={12} className="ml-auto" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Country link */}
              {podcast.country && COUNTRIES[podcast.country] && (
                <div className="card p-5">
                  <h3 className="font-serif text-sm text-stone mb-3 uppercase tracking-wide">Region</h3>
                  <Link
                    href={`/country/${podcast.country}`}
                    className="flex items-center gap-2 min-h-[44px] lg:min-h-0 text-stone-muted hover:text-stone text-sm transition-colors"
                  >
                    <span aria-hidden="true">{countryFlag(podcast.country)}</span>
                    <span>{COUNTRIES[podcast.country]} True Crime</span>
                    <ArrowRight size={12} className="ml-auto" />
                  </Link>
                </div>
              )}

              {/* Cases covered */}
              {relatedCases.length > 0 && (
                <div className="card p-5">
                  <h3 className="font-serif text-sm text-stone mb-3 uppercase tracking-wide">Cases covered</h3>
                  <div className="space-y-2">
                    {relatedCases.map(c => (
                      <Link
                        key={c.slug}
                        href={`/cases/${c.slug}`}
                        className="flex items-start gap-2 py-2 lg:py-0.5 text-stone-muted hover:text-stone text-sm lg:text-xs transition-colors group"
                      >
                        <ArrowRight size={11} className="text-crimson shrink-0 mt-0.5" />
                        <span>{c.name}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Podcasts like this */}
              <div className="card p-5">
                <h3 className="font-serif text-sm text-stone mb-3 uppercase tracking-wide">Liked this?</h3>
                <Link
                  href={likeHref}
                  className="flex items-center gap-2 min-h-[44px] lg:min-h-0 text-crimson hover:text-crimson/80 text-sm transition-colors font-medium"
                >
                  <span>Podcasts Like {podcast.title}</span>
                  <ArrowRight size={12} className="ml-auto" />
                </Link>
                <p className="text-stone-subtle text-xs mt-2">Find your next obsession</p>
              </div>

              {/* Hand-picked related pages for this profile */}
              {extras?.related && extras.related.length > 0 && (
                <div className="card p-5">
                  <h3 className="font-serif text-sm text-stone mb-3 uppercase tracking-wide">Related</h3>
                  <div className="space-y-2">
                    {extras.related.map(r => (
                      <Link
                        key={r.href}
                        href={r.href}
                        className="flex items-start gap-2 py-2 lg:py-0.5 text-stone-muted hover:text-white text-sm transition-colors"
                      >
                        <ArrowRight size={11} className="text-crimson shrink-0 mt-1" />
                        <span>{r.label}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Guides that feature this show */}
              {guides.length > 0 && (
                <div className="card p-5">
                  <h3 className="font-serif text-sm text-stone mb-3 uppercase tracking-wide">In our guides</h3>
                  <div className="space-y-2">
                    {guides.map(g => (
                      <Link
                        key={g.slug}
                        href={`/blog/${g.slug}`}
                        className="flex items-start gap-2 py-2 lg:py-0.5 text-stone-muted hover:text-white text-sm transition-colors"
                      >
                        <ArrowRight size={11} className="text-crimson shrink-0 mt-1" />
                        <span>{g.seoTitle ?? g.title}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Badge */}
              {podcast.quick_verdict && podcast.quick_verdict !== 'Avoid' && (
                <div className="card p-5">
                  <h3 className="font-serif text-sm text-stone mb-2 uppercase tracking-wide">Podcaster?</h3>
                  <p className="text-stone-subtle text-xs mb-3">
                    Show listeners you&apos;re listed on ListenTrueCrime.
                  </p>
                  <Link
                    href="/badge"
                    className="flex items-center gap-2 min-h-[44px] lg:min-h-0 text-crimson hover:text-crimson/80 text-sm font-medium transition-colors"
                  >
                    Get your badge
                    <ArrowRight size={12} className="ml-auto" />
                  </Link>
                </div>
              )}

              {/* Newsletter */}
              <div className="card p-5 bg-gradient-to-br from-ink-800 to-ink-700">
                <p className="text-xs text-crimson font-semibold uppercase tracking-widest mb-2">Newsletter</p>
                <p className="text-stone text-sm font-medium mb-1">Get weekly recommendations</p>
                <p className="text-stone-subtle text-xs mb-4">Curated picks, new reviews, hidden gems.</p>
                <NewsletterForm source="podcast_page" variant="minimal" />
              </div>
            </div>
          </div>

          <ContextualShopStrip source="podcast" className="mt-10 sm:mt-12" />

          {/* Similar podcasts */}
          {similar.length > 0 && (
            <div className="mt-10 sm:mt-12 pt-10 sm:pt-12 border-t border-white/[0.06]">
              <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 mb-5 sm:mb-6">
                <h2 className="heading-section text-2xl">
                  If you liked this, try…
                </h2>
                <Link
                  href={likeHref}
                  className="min-h-[44px] text-sm text-crimson hover:text-crimson/80 transition-colors flex items-center gap-1"
                >
                  See all alternatives <ArrowRight size={14} />
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
                {similar.map((p: PodcastWithStats) => (
                  <PodcastCard key={p.id} podcast={p} />
                ))}
              </div>
            </div>
          )}

          {/* Category cross-links */}
          {podcastCategories.length > 0 && (
            <div className="mt-10 sm:mt-12 pt-10 sm:pt-12 border-t border-white/[0.06]">
              <p className="text-stone-subtle text-sm mb-4">Explore more in these categories:</p>
              <div className="flex flex-wrap gap-3">
                {podcastCategories.map(cat => (
                  <Link
                    key={cat.slug}
                    href={`/category/${cat.slug}`}
                    className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-full bg-ink-800 border border-white/[0.08] text-stone-muted hover:text-stone hover:border-white/20 text-sm transition-colors"
                  >
                    {cat.emoji} {cat.label} <ArrowRight size={13} />
                  </Link>
                ))}
                <Link
                  href="/best-true-crime-podcasts"
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-full bg-ink-800 border border-white/[0.08] text-stone-muted hover:text-stone hover:border-white/20 text-sm transition-colors"
                >
                  ⭐ Best True Crime Podcasts <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  )
}

// Pre-build all published podcast pages at deploy time so every deploy
// serves current HTML (header, canonicals, schema) without waiting for ISR.
// revalidate keeps community rating data fresh in the background.
export async function generateStaticParams() {
  const supabase = createAdminClient()
  const { data } = await supabase
    .from('podcasts')
    .select('slug')
    .eq('is_published', true)
  return (data ?? []).map(p => ({ slug: p.slug }))
}

export const revalidate = 3600
