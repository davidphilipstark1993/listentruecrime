import type { Metadata } from 'next'
import Link from 'next/link'
import { getDocumentaryPosts } from '@/lib/blog'
import { getDocumentaryCollections } from '@/lib/documentary-collections'
import { PostCard } from '@/components/blog/PostCard'
import { Breadcrumbs } from '@/components/blog/Breadcrumbs'
import { AudibleBanner } from '@/components/affiliates/audible-banner'
import { ContextualShopStrip } from '@/components/shop/contextual-shop-strip'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { BASE } from '@/lib/seo/config'

const URL = `${BASE}/true-crime-documentaries`

export const metadata: Metadata = {
  title: 'True Crime Documentaries: Netflix and TV Case Guides',
  description:
    'Just watched a true crime documentary on Netflix? Our guides explain the real case, what the film leaves out, where it stands now and the podcasts to hear next.',
  alternates: { canonical: URL },
  openGraph: {
    title: 'True Crime Documentaries: Netflix and TV Case Guides',
    description:
      'The real cases behind Netflix and TV true crime documentaries, what each film adds, and the podcasts worth hearing next.',
    url: URL,
    type: 'website',
  },
}

export default function DocumentariesPage() {
  const posts = getDocumentaryPosts()
  const collections = getDocumentaryCollections(posts)

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'True Crime Documentaries: Netflix and TV Case Guides',
    url: URL,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: posts.length,
      itemListElement: posts.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${BASE}/blog/${p.slug}`,
        name: p.title,
      })),
    },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <Header />
      <main id="main-content" className="min-h-screen bg-ink-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20">
          <Breadcrumbs
            items={[
              { label: 'Home', href: '/' },
              { label: 'Blog', href: '/blog' },
              { label: 'Netflix & TV Documentaries' },
            ]}
          />
          <header className="mt-6 mb-10 max-w-3xl">
            <p className="text-2xs font-semibold uppercase tracking-widest text-crimson mb-2">
              Netflix &amp; TV documentaries
            </p>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-stone mb-4">
              True Crime Documentaries: Netflix and TV Case Guides
            </h1>
            <p className="text-stone-muted leading-relaxed mb-3">
              A documentary is one telling of a case, and a scripted drama is a dramatised one. Each guide here
              starts from a Netflix, streaming or TV true crime title and sets out the real case behind it: what
              happened, what the courts decided, what the screen version adds and what it leaves out, where things
              stand now, and the podcasts worth hearing next. Each card says whether the title is a documentary
              or a drama.
            </p>
            <p className="text-sm text-stone-subtle leading-relaxed">
              Facts are checked against court records and reputable reporting, and we separate what was proved
              from what is still argued. {posts.length} guide{posts.length !== 1 ? 's' : ''} so far, newest first.
            </p>
          </header>

          {collections.length > 0 && (
            <section aria-labelledby="by-theme" className="mb-14">
              <h2 id="by-theme" className="text-xl font-serif font-bold text-stone mb-2">
                Browse documentaries by theme
              </h2>
              <p className="text-sm text-stone-subtle mb-5">
                Jump to a collection, or scroll down for every guide.
              </p>
              <nav aria-label="Documentary collections" className="flex flex-wrap gap-2 mb-8">
                {collections.map(({ collection, posts: items }) => (
                  <a
                    key={collection.id}
                    href={`#${collection.id}`}
                    className="rounded-full border border-white/[0.1] px-3 py-1 text-xs text-stone-muted hover:border-crimson hover:text-stone"
                  >
                    {collection.title} ({items.length})
                  </a>
                ))}
              </nav>
              <div className="grid md:grid-cols-2 gap-6">
                {collections.map(({ collection, posts: items }) => (
                  <section
                    key={collection.id}
                    id={collection.id}
                    aria-labelledby={`${collection.id}-heading`}
                    className="scroll-mt-24 rounded-xl border border-white/[0.07] bg-ink-800/40 p-5"
                  >
                    <h3 id={`${collection.id}-heading`} className="font-serif font-semibold text-stone mb-1">
                      {collection.title}
                    </h3>
                    <p className="text-xs text-stone-subtle mb-3">{collection.blurb}</p>
                    <ul className="space-y-1.5 text-sm">
                      {items.map(p => (
                        <li key={p.slug}>
                          <Link href={`/blog/${p.slug}`} className="text-stone-muted hover:text-crimson">
                            {p.title}
                          </Link>
                          {p.screen && <span className="text-stone-subtle"> · {p.screen}</span>}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            </section>
          )}

          <h2 className="text-xl font-serif font-bold text-stone mb-5">All documentary guides</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {posts.map(post => (
              <PostCard key={post.slug} post={post} />
            ))}
          </div>

          <AudibleBanner placement="documentaries-bottom" className="mt-12" />
          <ContextualShopStrip source="documentaries" className="mt-8" />

          <div className="mt-12 rounded-xl border border-white/[0.07] bg-ink-800/40 p-6 text-sm text-stone-muted">
            Looking for something to listen to instead? Try our guides to the{' '}
            <Link href="/best-true-crime-podcasts" className="text-crimson hover:underline">best true crime podcasts</Link>{' '}
            and{' '}
            <Link href="/new-true-crime-podcasts" className="text-crimson hover:underline">new true crime podcasts</Link>, or browse{' '}
            <Link href="/cases" className="text-crimson hover:underline">podcasts by case</Link>.
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
