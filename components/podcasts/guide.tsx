import Link from 'next/link'
import { ORDER_LABEL, type PodcastGuide } from '@/content/podcasts/guides'
import { formatFactDate } from '@/lib/podcast-facts/display'

interface Source { label: string; url: string }

/**
 * Research-based guide to a show. Always says how it was made: from the show's feed and
 * listings, not from listening to every episode.
 */
export function Guide({ title, guide: g, feedUrl, appleUrl }: {
  title: string
  guide: PodcastGuide
  feedUrl?: string | null
  appleUrl?: string | null
}) {
  const sources: Source[] = [
    ...(feedUrl ? [{ label: 'the show’s RSS feed', url: feedUrl }] : []),
    ...(appleUrl ? [{ label: 'Apple Podcasts listing', url: appleUrl }] : []),
    ...(g.sources ?? []),
  ]
  return (
    <section aria-labelledby="guide" className="card p-5 sm:p-6">
      <h2 id="guide" className="heading-section text-xl mb-1">Our guide to {title}</h2>
      <p className="text-stone-subtle text-xs mb-4">
        Research-based: written from the show&apos;s feed and listings, not a listening review
        {' · '}checked {formatFactDate(g.checkedOn)}
        {' · '}<Link href="/how-we-review" className="underline underline-offset-2 hover:text-stone">How we research shows</Link>
      </p>
      <div className="space-y-3 text-stone-muted text-[15px] leading-relaxed">
        {g.about.map(p => <p key={p.slice(0, 40)}>{p}</p>)}
      </div>
      <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-4 mt-5 text-sm leading-relaxed">
        <div>
          <dt className="text-stone font-semibold mb-1">Format</dt>
          <dd className="text-stone-muted">{g.format}</dd>
        </div>
        <div>
          <dt className="text-stone font-semibold mb-1">Who it suits</dt>
          <dd className="text-stone-muted">{g.suits}</dd>
        </div>
        <div>
          <dt className="text-stone font-semibold mb-1">Where to start</dt>
          <dd className="text-stone-muted">{g.start}</dd>
        </div>
        <div>
          <dt className="text-stone font-semibold mb-1">Listening order</dt>
          <dd className="text-stone-muted">{ORDER_LABEL[g.order]}</dd>
        </div>
      </dl>
      {g.warnings && g.warnings.length > 0 && (
        <div className="mt-5">
          <h3 className="text-stone text-sm font-semibold mb-2">Content notes</h3>
          <ul className="list-disc pl-5 space-y-1 text-stone-muted text-sm">
            {g.warnings.map(w => <li key={w}>{w}</li>)}
          </ul>
        </div>
      )}
      {g.compare && g.compare.length > 0 && (
        <div className="mt-5">
          <h3 className="text-stone text-sm font-semibold mb-2">If you are choosing between shows</h3>
          <ul className="space-y-2 text-stone-muted text-sm leading-relaxed">
            {g.compare.map(c => (
              <li key={c.slug}>
                <Link href={`/podcasts/${c.slug}`} className="text-crimson hover:underline font-medium">{c.title}</Link>: {c.note}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-stone-subtle text-xs mt-5">
        {sources.length > 0 && (
          <>
            Sources:{' '}
            {sources.map((s, i) => (
              <span key={s.url}>{i > 0 && ', '}<a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-2 hover:text-stone">{s.label}</a></span>
            ))}.{' '}
          </>
        )}
        Spotted a mistake? <Link href="/corrections" className="underline underline-offset-2 hover:text-stone">Tell us</Link>.
      </p>
    </section>
  )
}
