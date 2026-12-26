import type { Metadata } from 'next'
import Link from 'next/link'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { Breadcrumbs } from '@/components/blog/Breadcrumbs'
import { PromotionPageView, TrackedLink } from '@/components/promotion/analytics'
import { audienceStats, loadAudience, SEARCH_SNAPSHOT } from '@/lib/audience'
import { formatDay } from '@/lib/promotion/campaigns'
import { enquiryHref, promotionPackages, PROMOTE_PATH, siteSponsorTier } from '@/lib/promotion/packages'
import { BASE, ogDefaults } from '@/lib/seo/config'
import { createAdminClient } from '@/lib/supabase/admin'

// Figures refresh from the database every hour; see lib/audience.ts.
export const revalidate = 3600

const TITLE = 'Media Kit: Audience and Advertising'
const DESCRIPTION = 'Who reads ListenTrueCrime, with dated and sourced audience figures, plus sponsorship and podcast promotion prices.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${BASE}/media-kit` },
  openGraph: { title: `${TITLE} | ListenTrueCrime`, description: DESCRIPTION, url: `${BASE}/media-kit`, ...ogDefaults(TITLE, 'Dated audience figures and prices') },
}

const rows = [
  ...promotionPackages.map(p => ({ id: p.id, name: p.name, price: p.price, summary: p.summary, href: `${PROMOTE_PATH}#packages`, action: 'Book online' })),
  { id: siteSponsorTier.id, name: siteSponsorTier.name, price: siteSponsorTier.price, summary: siteSponsorTier.summary, href: enquiryHref(siteSponsorTier.id), action: 'Ask about dates' },
]

export default async function MediaKitPage() {
  const audience = await loadAudience(createAdminClient())
  const stats = audienceStats(audience)
  const others = SEARCH_SNAPSHOT.clicks - SEARCH_SNAPSHOT.topCountries.reduce((n, c) => n + c.clicks, 0)
  const share = (clicks: number) => `${Math.round((clicks / SEARCH_SNAPSHOT.clicks) * 100)}%`

  return (
    <>
      <PromotionPageView page="media_kit" />
      <Header />
      <main id="main-content" className="pt-24 pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Promote Your Podcast', href: PROMOTE_PATH }, { label: 'Media Kit' }]} />
          <h1 className="heading-display text-4xl sm:text-5xl mt-6 mb-5">Media kit</h1>
          <p className="text-stone-muted text-lg leading-relaxed max-w-2xl mb-12">
            ListenTrueCrime helps people choose their next true crime podcast. We’re a small, specialist site, so the
            figures below are exact rather than rounded up, and each one says where it came from.
          </p>

          <section aria-labelledby="audience" className="mb-16">
            <h2 id="audience" className="heading-section text-2xl sm:text-3xl mb-6">Our audience</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-10">
              {stats.map(s => (
                <div key={s.label} className="border-t border-white/[0.08] py-5">
                  <dt className="text-stone-muted text-sm">{s.label.charAt(0).toUpperCase() + s.label.slice(1)}</dt>
                  <dd>
                    <span className="block font-serif text-3xl text-stone tabular-nums my-1">{s.figure}</span>
                    <span className="block text-stone-subtle text-xs leading-relaxed">{s.source}.</span>
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="where" className="mb-16">
            <h2 id="where" className="heading-section text-2xl sm:text-3xl mb-2">Where readers are</h2>
            <p className="text-stone-muted text-sm mb-5">
              Visits from Google search, {formatDay(SEARCH_SNAPSHOT.from)} to {formatDay(SEARCH_SNAPSHOT.to)}: {SEARCH_SNAPSHOT.clicks} in total. Visits from elsewhere aren’t split by country.
            </p>
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-stone-subtle"><th scope="col" className="py-2 font-medium">Country</th><th scope="col" className="py-2 font-medium text-right">Visits</th><th scope="col" className="py-2 font-medium text-right">Share</th></tr></thead>
              <tbody className="tabular-nums text-stone-muted">
                {[...SEARCH_SNAPSHOT.topCountries, { name: 'Everywhere else', clicks: others }].map(c => (
                  <tr key={c.name} className="border-t border-white/[0.06]"><td className="py-2.5 text-stone">{c.name}</td><td className="py-2.5 text-right">{c.clicks}</td><td className="py-2.5 text-right">{share(c.clicks)}</td></tr>
                ))}
              </tbody>
            </table>
          </section>

          <section aria-labelledby="options" className="mb-16">
            <h2 id="options" className="heading-section text-2xl sm:text-3xl mb-6">Ways to advertise</h2>
            <ul>
              {rows.map(r => (
                <li key={r.id} className="border-t border-white/[0.08] py-5 sm:grid sm:grid-cols-[1fr_auto] sm:gap-8 sm:items-center">
                  <div>
                    <h3 className="font-serif text-lg text-stone">{r.name}</h3>
                    <p className="text-stone tabular-nums text-sm my-1">{r.price}</p>
                    <p className="text-stone-muted text-sm leading-relaxed">{r.summary}</p>
                  </div>
                  <TrackedLink href={r.href} event="promote_cta_click" params={{ location: 'media_kit', package: r.id }} className="btn-outline mt-4 sm:mt-0 justify-center w-full sm:w-auto">
                    {r.action}
                  </TrackedLink>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="rules" className="space-y-3 text-stone-muted text-sm leading-relaxed max-w-2xl">
            <h2 id="rules" className="heading-section text-2xl sm:text-3xl mb-4">What we promise, and what we don’t</h2>
            <p>Every paid placement is labelled as an ad. Paying never changes a review, a rating, a recommendation or where a podcast ranks.</p>
            <p>You get impressions and clicks for each campaign. We can’t see what happens after someone reaches your podcast app, so we don’t report or promise listens or downloads.</p>
            <p>We keep podcast promotions off articles about real victims, and we turn down advertisers that don’t suit the subject.</p>
            <p>
              Read <Link href="/how-we-review" className="text-crimson hover:underline">how we review</Link> and our{' '}
              <Link href="/editorial-policy" className="text-crimson hover:underline">editorial policy</Link>, or{' '}
              <Link href={enquiryHref()} className="text-crimson hover:underline">ask us a question</Link>.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}
