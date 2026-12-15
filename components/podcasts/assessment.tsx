import Link from 'next/link'
import type { PodcastAssessment } from '@/content/podcasts/assessments'
import { formatFactDate } from '@/lib/podcast-facts/display'

/** Our own assessment of a show, always labelled with how it was made. */
export function Assessment({ title, assessment: a }: { title: string; assessment: PodcastAssessment }) {
  return (
    <section aria-labelledby="assessment" className="card p-5 sm:p-6">
      <h2 id="assessment" className="heading-section text-xl mb-1">Our assessment of {title}</h2>
      <p className="text-stone-subtle text-xs mb-4">
        {a.basis === 'listened' ? 'Based on listening and research' : 'Research-based: we have not listened to the whole show'}
        {' · '}{formatFactDate(a.assessedOn)}
        {' · '}<Link href="/how-we-review" className="underline underline-offset-2 hover:text-stone">How we assess shows</Link>
      </p>
      <div className="space-y-3 text-stone-muted text-[15px] leading-relaxed">
        {a.summary.map(p => <p key={p.slice(0, 40)}>{p}</p>)}
      </div>
      <div className="grid sm:grid-cols-2 gap-5 mt-5">
        {([['What works', a.strengths], ['Worth knowing first', a.limits]] as const).map(([h, items]) => (
          <div key={h}>
            <h3 className="text-stone text-sm font-semibold mb-2">{h}</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-stone-muted text-sm leading-relaxed">
              {items.map(i => <li key={i.slice(0, 40)}>{i}</li>)}
            </ul>
          </div>
        ))}
      </div>
      <h3 className="text-stone text-sm font-semibold mt-5 mb-1">Where to start</h3>
      <p className="text-stone-muted text-sm leading-relaxed">{a.startWith}</p>
      {a.compare.length > 0 && (
        <>
          <h3 className="text-stone text-sm font-semibold mt-5 mb-2">How it compares</h3>
          <ul className="space-y-2 text-stone-muted text-sm leading-relaxed">
            {a.compare.map(c => (
              <li key={c.slug}>
                <Link href={`/podcasts/${c.slug}`} className="text-crimson hover:underline font-medium">{c.title}</Link>: {c.note}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="text-stone-subtle text-xs mt-5">
        Sources:{' '}
        {a.sources.map((s, i) => (
          <span key={s.url}>{i > 0 && ', '}<a href={s.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-stone">{s.label}</a></span>
        ))}.{' '}
        Spotted a mistake? <Link href="/corrections" className="underline underline-offset-2 hover:text-stone">Tell us</Link>.
      </p>
    </section>
  )
}
