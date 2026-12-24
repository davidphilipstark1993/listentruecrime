import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { Breadcrumbs } from '@/components/blog/Breadcrumbs'
import { AffiliateDisclosure } from '@/components/affiliates/affiliate-disclosure'
import { FurtherReading } from '@/components/affiliates/further-reading'
import { disclosedProviders, getAffiliateProductsForPage } from '@/lib/affiliates/queries'
import { BASE, ogDefaults } from '@/lib/seo/config'
import { bookshopCollectionSchema, jsonLdString } from '@/lib/affiliates/bookshop-schema'

// Shared shell for /bookshop and its category pages. Every page carries the
// Amazon Associates sentence near the top, before the first affiliate link,
// and an "Ad" badge in the title area (the Phase 2 pattern for wholly
// affiliate pages). Products come only from `page` placements in
// /admin/affiliates and render only when active with a URL — nothing here
// invents a product, a price or a rating.

export const BOOKSHOP_CATEGORIES = [
  { href: '/bookshop/books', label: 'True Crime Books', description: 'The books behind the podcasts — investigations, memoirs and courtroom accounts.' },
  { href: '/bookshop/audiobooks', label: 'Audiobooks', description: 'The same stories, heard. For walks, commutes and long drives.' },
  { href: '/bookshop/games', label: 'Games', description: 'Murder mystery and cold case games for an evening in.' },
  { href: '/bookshop/gifts', label: 'Gifts', description: 'For the true crime fan in your life — under £20 and under £50.' },
  { href: '/bookshop/listening', label: 'Listening Gear', description: 'Headphones, earbuds and microphones for better listening.' },
] as const

export const BOOKSHOP_GUIDES = [
  { href: '/blog/best-true-crime-books-2027', label: 'Best True Crime Books 2027' },
  { href: '/blog/best-true-crime-books-on-kindle', label: 'Best True Crime Books on Kindle' },
  { href: '/blog/best-true-crime-audiobooks-on-audible', label: 'Best True Crime Audiobooks on Audible' },
  { href: '/blog/best-murder-mystery-games-for-adults', label: 'Best Murder Mystery Games for Adults' },
  { href: '/blog/best-cold-case-file-games', label: 'Best Cold Case File Games' },
  { href: '/blog/best-headphones-for-listening-to-podcasts', label: 'Best Headphones for Listening to Podcasts' },
  { href: '/blog/best-podcast-microphones-for-beginners', label: 'Best Podcast Microphones for Beginners' },
] as const

export function bookshopMetadata({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: `${BASE}${path}` },
    openGraph: {
      title: `${title} | ListenTrueCrime`,
      description,
      url: `${BASE}${path}`,
      ...ogDefaults(title, 'The ListenTrueCrime bookshop'),
    },
    twitter: { card: 'summary_large_image', title, description },
  }
}

/** "Ad" badge, matching the one on affiliate buying guides. */
export function AdBadge() {
  return (
    <span className="text-2xs font-semibold uppercase tracking-widest bg-white/10 text-stone px-2 py-0.5 rounded-full">
      Ad
    </span>
  )
}

export interface BookshopSection {
  heading: string
  body: string
  href?: string
  linkLabel?: string
}

interface BookshopPageProps {
  title: string
  description: string
  path: string
  /** Breadcrumb trail after Home (Bookshop is added automatically). */
  crumbs?: { label: string; href?: string }[]
  intro: string[]
  pageKey: string
  placement: string
  /** Extra products to show after the page's own (e.g. featured on the hub). */
  extraProducts?: import('@/lib/affiliates/queries').PublicAffiliateProduct[]
  extraHeading?: string
  sections?: BookshopSection[]
  showCategories?: boolean
  showGuides?: boolean
  productsHeading?: string
  /** Shown after the shelves, before the category and guide links. */
  newsletter?: ReactNode
}

export async function BookshopPage({
  title,
  description,
  path,
  crumbs,
  intro,
  pageKey,
  placement,
  extraProducts,
  extraHeading,
  sections,
  showCategories,
  showGuides,
  productsHeading = 'On the shelf',
  newsletter,
}: BookshopPageProps) {
  // A failed refresh keeps the last good shelf. Not during a build, where
  // there is no earlier page to keep and throwing would fail the deploy.
  const { products, note } = await getAffiliateProductsForPage('page', pageKey, 'uk', {
    throwOnError: process.env.NEXT_PHASE !== 'phase-production-build',
  })
  const extras = (extraProducts ?? []).filter(p => !products.some(own => own.slug === p.slug))
  // The Associates sentence must appear even if no product is live yet on
  // this shelf, so default to the Amazon provider when there is nothing to
  // disclose from.
  const providers = disclosedProviders([...products, ...extras])
  const disclosureProviders = providers.length > 0 ? providers : ['amazon']
  // Featured extras render above the page's own shelf, so they come first.
  const collectionSchema = bookshopCollectionSchema({
    title,
    description,
    path,
    products: [...extras, ...products],
    categories: showCategories ? BOOKSHOP_CATEGORIES : undefined,
  })

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(collectionSchema) }} />
      <Header />
      <main id="main-content" className="min-h-screen bg-ink-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 pb-16 sm:pb-20">
          <div className="max-w-[42rem]">
            <Breadcrumbs
              items={[
                { label: 'Home', href: '/' },
                { label: 'Bookshop', href: '/bookshop' },
                ...(crumbs ?? [{ label: title }]),
              ]}
            />
            <header className="mt-4 sm:mt-6 mb-6">
              <div className="flex items-center gap-2 mb-3">
                <p className="text-2xs font-semibold uppercase tracking-widest text-crimson">Bookshop</p>
                <AdBadge />
              </div>
              <h1 className="text-[1.75rem] sm:text-3xl lg:text-4xl font-serif font-bold text-stone leading-tight mb-4">
                {title}
              </h1>
              <p className="text-base text-stone-muted leading-relaxed max-w-2xl mb-5">{description}</p>
              <AffiliateDisclosure providers={disclosureProviders} className="mt-4" />
            </header>

            <div className="prose prose-invert prose-base max-w-none prose-p:text-stone-muted prose-p:leading-relaxed prose-headings:font-serif prose-headings:text-stone">
              {intro.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>

            {sections?.map(section => (
              <section key={section.heading} className="mt-10">
                <h2 className="font-serif text-xl font-semibold text-stone mb-3">{section.heading}</h2>
                <p className="text-stone-muted leading-relaxed">{section.body}</p>
                {section.href && (
                  <p className="mt-3">
                    <Link href={section.href} className="text-crimson hover:underline font-medium text-sm">
                      {section.linkLabel ?? 'Read the guide'} →
                    </Link>
                  </p>
                )}
              </section>
            ))}

            {extras.length > 0 && (
              <FurtherReading
                products={extras}
                placement={`${placement}-featured`}
                heading={extraHeading ?? 'Featured'}
                headingAs="h2"
                className="mt-10"
              />
            )}

            {products.length > 0 ? (
              <FurtherReading
                products={products}
                placement={placement}
                heading={productsHeading}
                headingAs="h2"
                note={note}
                className="mt-10"
              />
            ) : (
              <p className="mt-10 rounded-xl border border-white/[0.07] bg-ink-800/40 p-5 text-sm text-stone-muted">
                We&apos;re still stocking this shelf — check back soon, or start with one of the buying guides below.
              </p>
            )}

            {newsletter}

            {showCategories && (
              <section className="mt-12">
                <h2 className="font-serif text-xl font-semibold text-stone mb-5">Browse the shelves</h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {BOOKSHOP_CATEGORIES.map(cat => (
                    <Link
                      key={cat.href}
                      href={cat.href}
                      className="card-hover p-4 sm:p-5 flex flex-col gap-1.5"
                    >
                      <span className="text-stone text-sm font-semibold">{cat.label}</span>
                      <span className="text-stone-subtle text-xs leading-relaxed">{cat.description}</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {showGuides && (
              <section className="mt-12">
                <h2 className="font-serif text-xl font-semibold text-stone mb-5">Buying guides</h2>
                <ul className="space-y-2.5">
                  {BOOKSHOP_GUIDES.map(guide => (
                    <li key={guide.href}>
                      <Link href={guide.href} className="text-sm text-stone-subtle hover:text-stone transition-colors">
                        → {guide.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}
