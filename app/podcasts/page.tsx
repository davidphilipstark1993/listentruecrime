import type { Metadata } from 'next'
import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase/admin'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { BASE, ogDefaults } from '@/lib/seo/config'
import { buildBreadcrumbSchema } from '@/lib/seo/content'
import { countryFlag } from '@/lib/utils'

// A–Z index of every published podcast. /browse paginates 48 at a time and
// "similar podcasts" only reaches shows that share case types, so without this
// page a few dozen podcast pages had no link from any indexable page at all.
// One plain list gives every podcast page a crawlable, indexable link.
export const revalidate = 3600

type Row = { slug: string; title: string; country: string | null; case_types: string[] | null }

const TITLE = 'True Crime Podcast Reviews A–Z'
const DESCRIPTION = 'Every true crime podcast we have reviewed, A to Z. Open any show for its Binge Factor score, listener ratings and where to start listening.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${BASE}/podcasts` },
  openGraph: { title: TITLE, description: DESCRIPTION, url: `${BASE}/podcasts`, ...ogDefaults(TITLE) },
}

// Sort and group on the title without a leading "The"/"A"/"An", as a printed index would.
function sortKey(title: string): string {
  return title.replace(/^(the|a|an)\s+/i, '').toLowerCase()
}

function letterOf(title: string): string {
  const c = sortKey(title).charAt(0).toUpperCase()
  return c >= 'A' && c <= 'Z' ? c : '#'
}

async function getPodcasts(): Promise<Row[]> {
  const { data } = await createAdminClient()
    .from('podcasts')
    .select('slug, title, country, case_types')
    .eq('is_published', true)
    .eq('noindex', false)
    .limit(5000)
  return ((data ?? []) as Row[]).sort((a, b) => sortKey(a.title).localeCompare(sortKey(b.title)))
}

export default async function PodcastsIndexPage() {
  const podcasts = await getPodcasts()
  const groups = new Map<string, Row[]>()
  for (const p of podcasts) {
    const l = letterOf(p.title)
    groups.set(l, [...(groups.get(l) ?? []), p])
  }
  const letters = Array.from(groups.keys()).sort((a, b) => (a === '#' ? -1 : b === '#' ? 1 : a.localeCompare(b)))

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'Home', url: BASE },
    { name: 'All podcasts A–Z', url: `${BASE}/podcasts` },
  ])

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <Header />
      <main id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 pb-16 min-h-screen">
        <div className="mb-6 sm:mb-8 max-w-2xl">
          <h1 className="heading-display text-3xl sm:text-4xl mb-2">{TITLE}</h1>
          <p className="text-stone-muted text-sm">
            All {podcasts.length} podcasts in our directory, alphabetically. To filter by case type, country or
            platform, use <Link href="/browse" className="text-crimson hover:underline">Browse</Link>; for our
            top-rated picks, see the <Link href="/best-true-crime-podcasts" className="text-crimson hover:underline">best true crime podcasts</Link>.
          </p>
        </div>

        <nav aria-label="Jump to letter" className="flex flex-wrap gap-1.5 mb-8">
          {letters.map(l => (
            <a
              key={l}
              href={`#letter-${l === '#' ? 'num' : l}`}
              className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] text-sm rounded-md border border-white/[0.08] text-stone-muted hover:text-stone hover:border-white/[0.2] transition-colors"
            >
              {l}
            </a>
          ))}
        </nav>

        <div className="space-y-8">
          {letters.map(l => (
            <section key={l} id={`letter-${l === '#' ? 'num' : l}`} className="scroll-mt-24">
              <h2 className="heading-section text-xl mb-3 border-b border-white/[0.06] pb-2">{l}</h2>
              <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1">
                {groups.get(l)!.map(p => (
                  <li key={p.slug}>
                    <Link
                      href={`/podcasts/${p.slug}`}
                      className="flex items-baseline gap-2 min-h-[36px] py-1 text-sm text-stone-muted hover:text-stone transition-colors"
                    >
                      {p.country && <span aria-hidden="true">{countryFlag(p.country)}</span>}
                      <span>{p.title}</span>
                      {p.case_types?.[0] && <span className="text-2xs text-stone-subtle">{p.case_types[0]}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </>
  )
}
