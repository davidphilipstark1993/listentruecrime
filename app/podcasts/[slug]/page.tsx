import { notFound, permanentRedirect } from 'next/navigation'
import { PODCAST_SLUG_ALIASES } from '@/lib/seo/slug-aliases'
import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import { Star, Headphones, ArrowRight, ChevronDown, ChevronUp, Users, Mic, Play, ThumbsUp } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { RatingWidget } from '@/components/podcasts/rating-widget'
import { HelpfulWidget } from '@/components/podcasts/helpful-widget'
import { ReviewForm } from '@/components/podcasts/review-form'
import { PodcastCard } from '@/components/podcasts/podcast-card'
import { NewsletterForm } from '@/components/newsletter/newsletter-form'
import { buildBreadcrumbSchema } from '@/lib/seo/content'
import { countryDisplayName } from '@/lib/country-names'
import { listenLinks } from '@/lib/platform-urls'
import { listenActionSchema } from '@/lib/seo/listen-action'
import { buildPodcastMeta } from '@/lib/seo/podcast-meta'
import { getPros, getHostDescription, getPodcastPersonSchema } from '@/lib/seo/podcast-analysis'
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
import { AdSlot } from '@/components/ads/ad-slot'
import { ratingStatsOf } from '@/lib/rating-stats'
import { getProfileExtras } from '@/lib/seo/podcast-profile-extras'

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

// Derive "who it's for" text from podcast attributes
function getWhoIsItFor(podcast: any): string[] {
  const lines: string[] = []
  if (podcast.format_type === 'Serialized') lines.push('Listeners who enjoy following a single case from start to finish')
  if (podcast.format_type === 'Episodic') lines.push('Listeners who prefer variety — a new case with every episode')
  if (podcast.case_types?.includes('Cold Case')) lines.push('Cold case enthusiasts who love decades-old unsolved mysteries')
  if (podcast.case_types?.includes('Missing Person')) lines.push('Anyone fascinated by missing persons investigations')
  if (podcast.case_types?.includes('Investigative')) lines.push('Fans of original investigative journalism over retold news')
  // Courtroom alone must not imply a wrongful-conviction angle (e.g. The Woman in the Woods).
  if (podcast.case_types?.includes('Wrongful Conviction')) lines.push('Legal procedure enthusiasts and wrongful conviction advocates')
  else if (podcast.case_types?.includes('Courtroom')) lines.push('Listeners who like following a case through the courts, from charge to verdict')
  if (podcast.case_types?.includes('Serial Killer')) lines.push('Those interested in the psychology of serial offenders')
  if (podcast.case_types?.includes('Fraud') || podcast.case_types?.includes('White-Collar Crime')) lines.push('Fans of financial crime and corporate misconduct stories')
  if (podcast.host_style === 'Dual Host') lines.push('Listeners who enjoy a conversational, back-and-forth dynamic')
  if (podcast.factual_style === 'Purely Factual') lines.push('Those who prefer straight reporting over host commentary')
  if (podcast.country === 'UK') lines.push('Listeners interested in British cases and the UK criminal justice system')
  if (podcast.country === 'AU') lines.push('Fans of Australian true crime and its unique landscape and culture')
  return lines.slice(0, 4)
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

  const [reviews, similar, affiliateProducts] = await Promise.all([
    getReviews(podcast.id),
    getSimilarPodcasts(podcast),
    getAffiliateProductsForPage('podcast', slug),
  ])
  const podcastCategories = getPodcastCategories(podcast)
  const extras = getProfileExtras(slug)
  const whoIsItFor = extras?.whoFor ?? getWhoIsItFor(podcast)
  const relatedCases = getCasesForPodcast(slug)
  const guides = getGuidesForPodcastPage(slug, podcast.case_types)
  const stats = ratingStatsOf(podcast.rating_stats)
  const overallScore = stats?.avg_overall
  const year = new Date().getFullYear()
  const pros = getPros(podcast, stats)
  const hostInfo = getHostDescription(podcast)
  // Only platforms with an editor-entered URL count as available
  const countryName = countryDisplayName(podcast)
  const listenOn = listenLinks(podcast.platforms, podcast.platform_urls)
  const listenAction = listenActionSchema(listenOn)
  const personSchema = getPodcastPersonSchema(podcast)

  const allFaqs = [
    {
      q: `What is ${podcast.title} about?`,
      a: podcast.description ?? podcast.short_description ?? `${podcast.title} is a true crime podcast covering ${podcast.case_types?.join(', ') ?? 'real criminal cases'}.`,
    },
    {
      q: `Is ${podcast.title} worth listening to?`,
      a: `${podcast.quick_verdict ? `Our editorial verdict is "${podcast.quick_verdict}". ` : ''}${overallScore ? `The community has rated it ${overallScore.toFixed(1)}/10 overall. ` : ''}${podcast.short_description ?? ''}`,
    },
    {
      q: `Who is ${podcast.title} for?`,
      a: whoIsItFor.length > 0
        ? `${podcast.title} is ideal for: ${whoIsItFor.join('; ')}.`
        : `${podcast.title} is recommended for true crime enthusiasts who enjoy ${podcast.case_types?.join(' and ') ?? 'compelling crime stories'}.`,
    },
    {
      q: `What is the best episode of ${podcast.title} to start with?`,
      a: podcast.best_episode_to_start
        ? `We recommend starting with ${podcast.best_episode_to_start}. ${podcast.format_type === 'Serialized' ? 'As a serialized show, it\'s best to listen from the beginning of a season.' : 'Episodes can generally be enjoyed in any order.'}`
        : `${podcast.format_type === 'Serialized' ? `${podcast.title} is a serialized podcast — start from Episode 1 of any season for the full experience.` : 'Start with whichever case title sounds most interesting to you.'}`,
    },
    {
      q: `Where can I listen to ${podcast.title}?`,
      // Empty (so the question is hidden) when no platform URL has been entered
      a: listenOn.length ? `${podcast.title} is available on ${listenOn.map(l => l.name).join(', ')}.` : '',
    },
    {
      q: `What podcasts are similar to ${podcast.title}?`,
      a: similar.length > 0
        ? `If you enjoy ${podcast.title}, you might also like: ${similar.slice(0, 4).map(p => p.title).join(', ')}. See our full "Podcasts Like ${podcast.title}" page for more recommendations.`
        : `Browse our ${podcast.case_types?.slice(0, 1)[0] ?? 'true crime'} category for similar podcasts.`,
    },
  ]
  // A question with nothing to say is hidden rather than shown with an empty answer.
  // Hand-written questions (lib/seo/podcast-profile-extras.ts) come first.
  const extraFaqs = extras?.faqs ?? []
  const faqs = [
    ...extraFaqs,
    // Generated questions assume a podcast feed, so a not-a-podcast profile uses only its own
    ...(extras?.notAPodcast ? [] : allFaqs.filter(f => !extraFaqs.some(e => e.q.toLowerCase() === f.q.toLowerCase()))),
  ].filter(f => f.a.trim().length > 0)

  const ratingCount = stats?.rating_count ?? 0

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'PodcastSeries',
    name: podcast.title,
    description: podcast.description,
    image: podcast.image_url,
    url: `${BASE}/podcasts/${slug}`,
    inLanguage: 'en',
    datePublished: podcast.created_at?.split('T')[0],
    dateModified: podcast.updated_at?.split('T')[0],
    ...(podcast.case_types?.length && { genre: podcast.case_types }),
    ...(countryName && { countryOfOrigin: { '@type': 'Country', name: countryName } }),
    // ListenAction targets are the real, editor-entered listen URLs only
    ...(listenAction && { potentialAction: listenAction }),
    // aggregateRating (community) and the editor's review, nested; see lib/seo/podcast-rating-schema.ts
    ...podcastRatingSchema(
      { ...podcast, avg_overall: overallScore ?? null, rating_count: ratingCount },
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

  return (
    <>
      {/* No PodcastSeries markup for a profile that is about a TV show with no podcast feed */}
      {!extras?.notAPodcast && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      {personSchema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }} />}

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
                  {extras?.subtitle ?? `True crime podcast review — ${year}`}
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
                  {podcast.rating != null && (
                    <div className="flex items-center gap-2">
                      <span className={cn('score-badge text-sm', scoreBg(podcast.rating))}>
                        {Number(podcast.rating).toFixed(1)}
                      </span>
                      <span className="text-stone-subtle text-xs">
                        {podcast.rating_is_provisional ? 'Provisional rating' : 'Editorial rating'}
                      </span>
                    </div>
                  )}
                  {podcast.binge_factor != null && (
                    <div className="flex items-center gap-2">
                      <span className="score-badge text-sm bg-gold-faint text-gold-light border border-gold/30">
                        {Number(podcast.binge_factor).toFixed(0)}
                      </span>
                      <span className="text-stone-subtle text-xs">
                        <Link href="/how-we-review" className="hover:text-stone underline decoration-white/20 underline-offset-2">Binge Factor</Link> /10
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
                  {podcast.quick_verdict && (
                    <span className={cn(
                      'text-xs font-medium px-2.5 py-1 rounded-full',
                      podcast.quick_verdict === 'Must listen'
                        ? 'bg-crimson/15 text-crimson border border-crimson/20'
                        : 'bg-ink-700 text-stone-muted'
                    )}>
                      {podcast.quick_verdict}
                    </span>
                  )}
                </div>

                {/* Listen on — the main thing a visitor wants next, so it sits in
                    the hero as full-size buttons (real anchors, only platforms
                    with an entered URL). Two-up on phones, inline from sm. */}
                {listenOn.length > 0 && (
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
                  {[
                    { label: 'Format', value: podcast.format_type },
                    { label: 'Host style', value: podcast.host_style },
                    { label: 'Style', value: podcast.factual_style },
                    { label: 'Episode length', value: podcast.episode_length },
                    { label: 'Episodes', value: podcast.episode_count },
                    { label: 'Country', value: countryName },
                  ].filter(i => i.value).map(item => (
                    <div key={item.label} className="flex flex-col lg:flex-row lg:justify-between gap-0.5 lg:gap-3 min-w-0">
                      <dt className="text-stone-subtle text-xs">{item.label}</dt>
                      <dd className="text-stone text-sm lg:text-xs lg:text-right break-words">{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

            {/* Main column */}
            <div className="lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:row-span-2 space-y-6 sm:space-y-8 min-w-0">

              {/* Editorial Quick Verdict */}
              {(podcast.newsletter_worthy_summary || podcast.quick_verdict) && (
                <div className="card p-5 sm:p-6 border-crimson/20 bg-crimson/5">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-2xs text-crimson font-semibold uppercase tracking-widest">Quick Verdict</span>
                    {podcast.quick_verdict && (
                      <span className={cn(
                        'text-xs font-medium px-2 py-0.5 rounded-full',
                        podcast.quick_verdict === 'Must listen'
                          ? 'bg-crimson/20 text-crimson'
                          : 'bg-ink-700 text-stone-muted'
                      )}>
                        {podcast.quick_verdict}
                      </span>
                    )}
                  </div>
                  {podcast.newsletter_worthy_summary && (
                    <blockquote className="text-stone text-sm sm:text-base leading-relaxed font-medium italic">
                      &quot;{podcast.newsletter_worthy_summary}&quot;
                    </blockquote>
                  )}
                  <div className="mt-3 pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <span className="text-stone-subtle text-xs">
                      By <Link href="/authors/david-stark" className="text-stone-muted hover:text-crimson transition-colors">David Stark</Link>
                    </span>
                    <Link href="/how-we-review" className="inline-flex items-center min-h-[44px] text-xs text-stone-subtle hover:text-crimson transition-colors">
                      How we review →
                    </Link>
                  </div>
                </div>
              )}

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

              {/* Pros & Cons */}
              {pros.length > 0 && (
                <div className="card p-5 sm:p-6">
                  <h2 className="font-serif text-lg text-stone mb-5">Pros</h2>
                  <div className="grid gap-5">
                    {pros.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <ThumbsUp size={14} className="text-emerald-400" />
                          <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Pros</span>
                        </div>
                        <ul className="space-y-2">
                          {pros.map((p, i) => (
                            <li key={i} className="flex items-start gap-2 text-stone-muted text-sm">
                              <span className="text-emerald-400 mt-0.5 shrink-0 text-xs">+</span>
                              {p}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Host information */}
              {hostInfo && (
                <div className="card p-5 sm:p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Mic size={15} className="text-crimson" />
                    <h2 className="font-serif text-lg text-stone">About the host</h2>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-crimson/15 border border-crimson/20 flex items-center justify-center shrink-0">
                      <Mic size={16} className="text-crimson" />
                    </div>
                    <div>
                      {hostInfo.name ? (
                        <>
                          <p className="text-stone text-sm font-semibold mb-1">{hostInfo.name}</p>
                          <p className="text-stone-muted text-sm leading-relaxed">{hostInfo.detail}</p>
                        </>
                      ) : (
                        <>
                          <p className="text-stone text-sm font-medium mb-1">{hostInfo.headline}</p>
                          <p className="text-stone-muted text-sm leading-relaxed">{hostInfo.detail}</p>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Description */}
              {podcast.description && (
                <div className="card p-5 sm:p-6">
                  <h2 className="font-serif text-lg text-stone mb-3">About this podcast</h2>
                  <p className="text-stone-muted text-sm leading-relaxed">{podcast.description}</p>
                </div>
              )}

              {/* Best episode to start */}
              {podcast.best_episode_to_start && (
                <div className="card p-5 sm:p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Play size={15} className="text-crimson" />
                    <h2 className="font-serif text-lg text-stone">Best episode to start with</h2>
                  </div>
                  <div className="bg-ink-800 rounded-lg p-4">
                    <p className="text-stone font-medium text-sm">{podcast.best_episode_to_start}</p>
                    <p className="text-stone-subtle text-xs mt-1">
                      {podcast.format_type === 'Serialized'
                        ? 'Serialized format — listen from the beginning for the full experience'
                        : 'Episodic format — episodes can generally be enjoyed in any order'}
                    </p>
                  </div>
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
              <div>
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
              </div>
            </div>

            {/* Sidebar */}
            <div className="lg:col-start-3 lg:row-start-2 space-y-5 min-w-0">
              {/* Editorially chosen affiliate products — only when added in /admin/affiliates */}
              <FurtherReading products={affiliateProducts.products} note={affiliateProducts.note} placement="podcast-sidebar" variant="sidebar" headingAs="h3" />

              {/* This podcast's own promotion campaign, if one is running */}
              <AdSlot placement="promoted_profile" podcastId={podcast.id} />

              {/* Cross-promotion (managed in /admin/ads) */}
              <AdSlot placement="podcast_review" />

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
                    Show listeners this podcast has been independently reviewed.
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
