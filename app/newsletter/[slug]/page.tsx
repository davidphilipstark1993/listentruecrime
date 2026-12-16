import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { createAdminClient } from '@/lib/supabase/admin'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { Breadcrumbs } from '@/components/blog/Breadcrumbs'
import { NewsletterForm } from '@/components/newsletter/newsletter-form'
import { scoreColor } from '@/lib/utils'
import { BASE, ogDefaults } from '@/lib/seo/config'

interface Props {
  params: Promise<{ slug: string }>
}

async function getIssue(slug: string) {
  const admin = createAdminClient()
  const { data } = await admin
    .from('newsletters')
    .select(`
      *,
      newsletter_podcasts (
        position, blurb,
        podcast:podcasts (title, slug, image_url, website_url, is_published),
        discovery:podcast_discoveries (podcast_name, artwork_url, website_url, apple_url, spotify_url, score, hosts, format, episode_count),
        submission:newsletter_submissions (podcast_name, artwork_url, hosts, podcast_url, website_url, curator_rating)
      )
    `)
    .eq('slug', slug)
    .in('status', ['sent', 'archived'])
    .single()
  return data
}

export async function generateStaticParams() {
  const admin = createAdminClient()
  const { data } = await admin.from('newsletters').select('slug').in('status', ['sent', 'archived'])
  return (data ?? []).map(n => ({ slug: n.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const issue = await getIssue(slug)
  if (!issue) return {}

  const lead = (issue.editors_note ?? issue.body ?? issue.intro)?.replace(/\s+/g, ' ').trim()
  const description = (lead && lead.length > 160 ? `${lead.slice(0, 157)}…` : lead) || `Five true crime podcasts worth listening to — issue #${issue.issue_number} of the ListenTrueCrime newsletter.`

  // Every issue shares the same editorial title ("5 True Crime Podcasts Worth
  // Listening To"), which Search Console reads as duplicates — make each unique.
  const title = issue.seo_title?.trim() ? { absolute: issue.seo_title.trim() } : `${issue.title} — Issue #${issue.issue_number}`
  const ogTitle = issue.og_title?.trim() || issue.seo_title?.trim() || `${issue.title} — Issue #${issue.issue_number}`

  const metaDescription = issue.meta_description?.trim() || description
  const ogDescription = issue.og_description?.trim() || metaDescription
  const canonical = issue.canonical_url?.trim() || `${BASE}/newsletter/${issue.slug}`

  return {
    title,
    description: metaDescription,
    ...(issue.noindex && { robots: { index: false, follow: true } }),
    alternates: { canonical },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonical,
      ...ogDefaults(ogTitle, 'The ListenTrueCrime Newsletter', 'article'),
      publishedTime: issue.sent_at ?? issue.publication_date,
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description: ogDescription,
    },
  }
}

export const revalidate = 3600

export default async function NewsletterIssuePage({ params }: Props) {
  const { slug } = await params
  const issue = await getIssue(slug)
  if (!issue) notFound()

  const items = (issue.newsletter_podcasts ?? []).sort((a: any, b: any) => a.position - b.position)

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: issue.title,
    datePublished: issue.sent_at ?? issue.publication_date,
    dateModified: issue.updated_at,
    url: `${BASE}/newsletter/${issue.slug}`,
    author: { '@type': 'Organization', name: 'ListenTrueCrime' },
    publisher: { '@type': 'Organization', name: 'ListenTrueCrime' },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <Header />
      <main id="main-content" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Newsletter', href: '/newsletter' }, { label: `Issue #${issue.issue_number}` }]} />

        <div className="mt-4 mb-10">
          <p className="text-2xs text-crimson font-semibold uppercase tracking-widest mb-2">
            Issue #{issue.issue_number} · {new Date(issue.publication_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <h1 className="heading-display text-3xl sm:text-4xl mb-4">{issue.title}</h1>
          {issue.editors_note && (
            <div className="border-l-2 border-crimson pl-4 mb-5">
              <p className="text-2xs text-crimson font-semibold uppercase tracking-widest mb-2">Editor&rsquo;s note</p>
              <p className="text-stone-muted text-base leading-relaxed whitespace-pre-line">{issue.editors_note}</p>
            </div>
          )}
          {(issue.body ?? issue.intro) && <p className="text-stone-muted text-base leading-relaxed whitespace-pre-line">{issue.body ?? issue.intro}</p>}
        </div>

        <div className="space-y-8 mb-12">
          {items.map((item: any) => {
            // Three possible sources, in priority order: a linked directory
            // podcast, an auto-discovery candidate, or (most common for the
            // manual weekly workflow) the curator's own submission fields —
            // a podcast doesn't need a directory page to appear here.
            const title = item.podcast?.title ?? item.discovery?.podcast_name ?? item.submission?.podcast_name ?? 'Untitled'
            const artwork = item.podcast?.image_url ?? item.discovery?.artwork_url ?? item.submission?.artwork_url
            // Past issues keep the show's name, but only link to listings that are still published.
            const podcastHref = item.podcast?.slug && item.podcast.is_published ? `/podcasts/${item.podcast.slug}` : undefined
            const hosts = item.discovery?.hosts?.map((h: { name: string }) => h.name).join(', ') ?? item.submission?.hosts
            const score = item.discovery?.score ?? item.submission?.curator_rating
            const externalUrl = item.submission?.podcast_url ?? item.submission?.website_url

            return (
              <div key={item.position} className="card p-6">
                <div className="flex items-start gap-4 mb-3">
                  {artwork && (
                    <Image src={artwork} alt={title} width={64} height={64} className="rounded-lg shrink-0" unoptimized />
                  )}
                  <div>
                    <span className="text-2xs text-crimson font-semibold">#{item.position}</span>
                    {podcastHref ? (
                      <Link href={podcastHref} className="block text-stone font-serif font-semibold text-xl hover:text-crimson transition-colors">
                        {title}
                      </Link>
                    ) : (
                      <h2 className="text-stone font-serif font-semibold text-xl">{title}</h2>
                    )}
                    <p className="text-stone-subtle text-xs mt-1">
                      {[hosts, item.discovery?.format, item.discovery?.episode_count != null ? `${item.discovery.episode_count} episodes` : null]
                        .filter(Boolean)
                        .join(' · ')}
                      {score != null && (
                        <span className={`ml-2 font-medium ${scoreColor(score)}`}>{score}/10</span>
                      )}
                    </p>
                  </div>
                </div>
                <p className="text-stone-muted text-sm leading-relaxed whitespace-pre-line mb-4">{item.blurb}</p>
                <div className="flex flex-wrap gap-4 text-xs">
                  {podcastHref && <Link href={podcastHref} className="text-crimson hover:underline">Full review →</Link>}
                  {item.discovery?.apple_url && <a href={item.discovery.apple_url} target="_blank" className="text-crimson hover:underline">Apple Podcasts →</a>}
                  {item.discovery?.spotify_url && <a href={item.discovery.spotify_url} target="_blank" className="text-crimson hover:underline">Spotify →</a>}
                  {!podcastHref && externalUrl && <a href={externalUrl} target="_blank" className="text-crimson hover:underline">Listen →</a>}
                </div>
              </div>
            )
          })}
        </div>

        {issue.conclusion && (
          <div className="mb-12">
            <p className="text-2xs text-crimson font-semibold uppercase tracking-widest mb-2">Wrapping up</p>
            <p className="text-stone-muted text-base leading-relaxed whitespace-pre-line">{issue.conclusion}</p>
          </div>
        )}

        <div className="card p-6">
          <p className="text-stone font-semibold text-sm mb-3">Get the next issue</p>
          <NewsletterForm source="newsletter_issue_footer" showFirstName />
        </div>
      </main>
      <Footer />
    </>
  )
}
