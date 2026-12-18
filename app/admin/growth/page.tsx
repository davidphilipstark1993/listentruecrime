import type { ReactNode } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { SOURCE_LABELS } from '@/lib/growth/labels'
import { FLOWS } from '@/lib/growth/metrics'
import { gaugeLine, isStale, loadReport, metricLine, windowsFor, type Comparison, type Format, type GrowthReport, type MetricLine, type TopItem } from '@/lib/growth/report'
import type { SourceRow } from '@/lib/growth/types'
import { loadSiteViews, type SiteViewsSummary } from '@/lib/growth/site-views'

export const metadata = { title: 'Growth', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

const num = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 })
const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })
const show = (v: number | null, f: Format) =>
  v === null ? '—' : f === 'percent' ? `${(v * 100).toFixed(1)}%` : f === 'position' ? v.toFixed(1) : f === 'pence' ? gbp.format(v / 100) : num.format(v)
const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const span = (w: { start: string; end: string }) => `${day(w.start)} – ${day(w.end)}`
const utc = (t: string | null) => (t ? `${t.slice(0, 16).replace('T', ' ')} UTC` : 'never')

const STATUS: Record<string, [string, string]> = {
  ok: ['Synced', 'bg-emerald-500/10 text-emerald-400'],
  partial: ['Synced, with gaps', 'bg-amber-500/10 text-amber-300'],
  failed: ['Sync failed', 'bg-red-500/10 text-red-400'],
  not_configured: ['Access needed', 'bg-amber-500/10 text-amber-300'],
  unavailable: ['Unavailable', 'bg-white/5 text-stone-subtle'],
  stale: ['Out of date', 'bg-red-500/10 text-red-400'],
}

function Badge({ s, now }: { s?: SourceRow; now: Date }) {
  const key = !s ? 'not_configured' : (s.status === 'ok' || s.status === 'partial') && isStale(s, now) ? 'stale' : s.status
  const [label, colour] = s ? STATUS[key] : ['Not synced yet', STATUS.unavailable[1]]
  return <span className={`text-xs px-2 py-0.5 rounded-full whitespace-nowrap ${colour}`}>{label}</span>
}

/** Where a section's figures come from, what they cover, and anything wrong with them. */
function SourceLine({ s, name, now }: { s?: SourceRow; name: string; now: Date }) {
  // Only sources with daily figures are compared period against period.
  const w = FLOWS[name] ? windowsFor(s) : null
  return (
    <div className="text-xs text-stone-subtle space-y-1 mb-3">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-stone-muted">{SOURCE_LABELS[name]}</span>
        <Badge s={s} now={now} />
        {s?.data_through && <span>Data to {day(s.data_through)}</span>}
        <span>Last successful sync: {utc(s?.last_success_at ?? null)}</span>
      </p>
      {w && <p>7 days: {span(w['7d'])}, against {span(w['7d_prev'])}. 28 days: {span(w['28d'])}, against {span(w['28d_prev'])}.</p>}
      {s?.error && <p className="text-amber-300">{s.error}</p>}
      {s?.warnings.map(x => <p key={x} className="text-amber-300">{x}</p>)}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mb-10"><h2 className="font-serif text-lg text-stone mb-2">{title}</h2>{children}</section>
}

const th = 'px-4 py-2.5 text-stone-subtle text-xs font-medium'
const td = 'px-4 py-2 text-sm tabular-nums'

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="card overflow-x-auto mb-4">
      <table className="w-full">
        <thead><tr className="border-b border-white/[0.06]">{head.map((h, i) => <th key={h} className={`${th} ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-white/[0.04]">{children}</tbody>
      </table>
    </div>
  )
}

function Change({ c, format, better }: { c: Comparison; format: Format; better: MetricLine['better'] }) {
  if (c.current === null || c.previous === null) return <span className="text-stone-subtle">—</span>
  const diff = c.current - c.previous
  const text = format === 'position' ? Math.abs(diff).toFixed(1)
    : format === 'percent' ? `${Math.abs(diff * 100).toFixed(1)} pts`
    : c.previous === 0 ? show(Math.abs(diff), format) : `${Math.abs((diff / c.previous) * 100).toFixed(0)}%`
  if (Math.abs(diff) < 1e-9) return <span className="text-stone-subtle">No change</span>
  const good = better === 'neutral' ? null : (diff > 0) === (better === 'up')
  return <span className={good === null ? 'text-stone-muted' : good ? 'text-emerald-400' : 'text-red-400'}>{diff > 0 ? '+' : '−'}{text}</span>
}

function Metrics({ lines }: { lines: MetricLine[] }) {
  return (
    <Table head={['Measure', '7 days', 'Previous 7', 'Change', '28 days', 'Previous 28', 'Change ']}>
      {lines.map(l => (
        <tr key={l.label}>
          <td className={`${td} text-stone`}>{l.label}</td>
          {[l.d7, l.d28].flatMap((c, i) => [
            <td key={`c${i}`} className={`${td} text-right text-stone font-medium`}>{show(c.current, l.format)}{c.note && <span className="block text-2xs text-amber-300 font-normal">{c.note}</span>}</td>,
            <td key={`p${i}`} className={`${td} text-right text-stone-muted`}>{show(c.previous, l.format)}</td>,
            <td key={`d${i}`} className={`${td} text-right`}><Change c={c} format={l.format} better={l.better} /></td>,
          ])}
        </tr>
      ))}
    </Table>
  )
}

const Empty = ({ children }: { children: ReactNode }) => <p className="card px-4 py-3 mb-4 text-sm text-stone-muted">{children}</p>

function Search({ title, items, label = k => k }: { title: string; items: TopItem[]; label?: (k: string) => string }) {
  if (!items.length) return null
  return (
    <Table head={[title, 'Clicks', 'Previous', 'Impressions', 'CTR', 'Avg position']}>
      {items.map(i => (
        <tr key={i.key}>
          <td className={`${td} text-stone max-w-md truncate`} title={i.key}>{label(i.key)}</td>
          <td className={`${td} text-right text-stone`}>{num.format(i.clicks)}</td>
          <td className={`${td} text-right text-stone-muted`}>{i.previous ? num.format(Number(i.previous.clicks)) : '—'}</td>
          <td className={`${td} text-right text-stone-muted`}>{num.format(i.impressions)}</td>
          <td className={`${td} text-right text-stone-muted`}>{i.impressions ? `${((i.clicks / i.impressions) * 100).toFixed(1)}%` : '—'}</td>
          <td className={`${td} text-right text-stone-muted`}>{i.position.toFixed(1)}</td>
        </tr>
      ))}
    </Table>
  )
}

function Counts({ title, unit, items }: { title: string; unit: string; items: { key: string; current: number; previous: number | null }[] }) {
  return (
    <Table head={[title, unit, 'Previous']}>
      {items.slice(0, 20).map(i => (
        <tr key={i.key}>
          <td className={`${td} text-stone`}>{i.key}</td>
          <td className={`${td} text-right text-stone`}>{num.format(i.current)}</td>
          <td className={`${td} text-right text-stone-muted`}>{i.previous === null ? '—' : num.format(i.previous)}</td>
        </tr>
      ))}
    </Table>
  )
}

const path = (u: string) => { try { return new URL(u).pathname } catch { return u } }
const regions = new Intl.DisplayNames(['en-GB'], { type: 'region' })
// Search Console uses three-letter codes; name the ones that matter here and show the rest as given.
const A3: Record<string, string> = { gbr: 'GB', usa: 'US', irl: 'IE', aus: 'AU', nzl: 'NZ', can: 'CA', zaf: 'ZA', ind: 'IN', deu: 'DE', fra: 'FR', nld: 'NL', esp: 'ES', ita: 'IT', swe: 'SE', nor: 'NO', dnk: 'DK', bel: 'BE', phl: 'PH', pol: 'PL', prt: 'PT' }
const country = (c: string) => (A3[c] ? regions.of(A3[c]) ?? c : c.toUpperCase())

function SiteViews({ v, days }: { v: SiteViewsSummary | null; days: 7 | 28 }) {
  if (!v) return <Empty>Page counts could not be loaded. Check that migration 051 has been applied.</Empty>
  if (!v.since) return <Empty>No page views counted yet. Counting starts once this release and migration 051 are live.</Empty>
  const t = v.totals
  const partial = (windowDays: number) => v.since! > addDaysIso(v.today, -windowDays) ? ' (partial: counting began ' + day(v.since!) + ')' : ''
  const pct = (c: number, p: number) => (p ? `${c >= p ? '+' : '−'}${Math.abs(((c - p) / p) * 100).toFixed(0)}%` : '—')
  const last14 = v.days.slice(-14)
  const max = Math.max(1, ...last14.map(d => d.value))
  return (
    <>
      <Table head={['Measure', 'Page views', 'Previous', 'Change']}>
        <tr><td className={`${td} text-stone`}>Today so far</td><td className={`${td} text-right text-stone font-medium`}>{num.format(t.today)}</td><td className={`${td} text-right text-stone-muted`}>—</td><td className={`${td} text-right text-stone-muted`}>—</td></tr>
        <tr><td className={`${td} text-stone`}>Yesterday</td><td className={`${td} text-right text-stone font-medium`}>{num.format(t.yesterday)}</td><td className={`${td} text-right text-stone-muted`}>—</td><td className={`${td} text-right text-stone-muted`}>—</td></tr>
        <tr><td className={`${td} text-stone`}>Last 7 days{partial(7)}</td><td className={`${td} text-right text-stone font-medium`}>{num.format(t.d7)}</td><td className={`${td} text-right text-stone-muted`}>{num.format(t.prev7)}</td><td className={`${td} text-right text-stone-muted`}>{pct(t.d7, t.prev7)}</td></tr>
        <tr><td className={`${td} text-stone`}>Last 28 days{partial(28)}</td><td className={`${td} text-right text-stone font-medium`}>{num.format(t.d28)}</td><td className={`${td} text-right text-stone-muted`}>{num.format(t.prev28)}</td><td className={`${td} text-right text-stone-muted`}>{pct(t.d28, t.prev28)}</td></tr>
      </Table>
      {last14.length > 0 && (
        <Table head={['Day', 'Page views', '']}>
          {last14.slice().reverse().map(d => (
            <tr key={d.date}>
              <td className={`${td} text-stone`}>{day(d.date)}{d.date === v.today ? ' (so far)' : ''}</td>
              <td className={`${td} text-right text-stone`}>{num.format(d.value)}</td>
              <td className={`${td} w-1/2`}><div className="h-2 rounded bg-crimson/60" style={{ width: `${(d.value / max) * 100}%` }} /></td>
            </tr>
          ))}
        </Table>
      )}
      {v.top.length > 0 && <Counts title={`Top pages, last ${days} days`} unit="Views" items={v.top.map(p => ({ key: p.key, current: p.value, previous: null }))} />}
      <p className="text-xs text-stone-subtle mb-4">
        Counted on our own server for every visitor, with no cookies and nothing stored about the visitor, so unlike Google Analytics it includes people who refuse consent. Known crawlers are left out; full days only for 7 and 28 days.
      </p>
    </>
  )
}

const addDaysIso = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) }

async function getReport(days: 7 | 28): Promise<{ report: GrowthReport | null; siteViews: SiteViewsSummary | null; error: string | null }> {
  // The visitor's own session, not the service role: middleware gates /admin,
  // and row-level security independently limits these tables to admins.
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect('/auth/login?redirect=/admin/growth')
  const { data: profile } = await db.from('profiles').select('is_admin').eq('id', user.id).single()
  if (!profile?.is_admin) redirect('/')
  const siteViews = await loadSiteViews(db, new Date(), days).catch(err => {
    console.error('Site views failed to load:', err instanceof Error ? err.message : err)
    return null
  })
  try {
    return { report: await loadReport(db, new Date()), siteViews, error: null }
  } catch (err) {
    console.error('Growth report failed to load:', err instanceof Error ? err.message : err)
    return { report: null, siteViews, error: err instanceof Error ? err.message : 'Unknown error' }
  }
}

export default async function GrowthPage({ searchParams }: { searchParams: { days?: string } }) {
  const days: 7 | 28 = searchParams.days === '7' ? 7 : 28
  const { report, siteViews, error } = await getReport(days)
  const now = new Date()

  if (!report) {
    return (
      <div className="p-8">
        <h1 className="heading-display text-2xl mb-4">Growth</h1>
        <Empty>The report could not be loaded ({error}). If this is a new setup, check that migration 043 has been applied.</Empty>
      </div>
    )
  }

  const { sources: s, index, daily } = report
  const line = (source: string, label: string, metric: string, opts?: Parameters<typeof metricLine>[4]) => metricLine(index, s[source], label, metric, opts)
  const clicksByPage = report.pages('affiliate_clicks', 'clicks', 'page:', days)
  const clicksByStore = report.pages('affiliate_clicks', 'clicks', 'store:', days)
  const eligible = report.pages('ga4', 'eligible_page_views', 'page:', days)
  const accrued = report.pages('commissions', 'accrued', 'currency:', days)
  const seo = s.technical_seo?.detail ?? {}
  const tasks = s.tasks?.detail ?? {}
  const inspected = report.inspections

  return (
    <div className="p-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="heading-display text-2xl mb-1">Growth</h1>
        <p className="text-stone-subtle text-sm">
          Updated daily. Days are UK calendar days unless stated; sync times are UTC. A dash means the figure is not known; a 0 was measured.
        </p>
        <p className="text-stone-subtle text-sm mt-1">
          Last run: {report.lastRun ? `${utc(report.lastRun.started_at)} (${report.lastRun.status})` : 'none yet'}
        </p>
        <div className="flex gap-2 mt-4 text-sm" role="group" aria-label="Period for the detailed lists">
          {([7, 28] as const).map(d => (
            <Link key={d} href={`/admin/growth?days=${d}`} aria-current={d === days ? 'true' : undefined}
              className={`px-3 py-1.5 rounded-lg ${d === days ? 'bg-white/10 text-stone' : 'text-stone-muted hover:text-stone'}`}>
              Lists: {d} days
            </Link>
          ))}
        </div>
      </div>

      <Section title="Site views (first-party)">
        <SiteViews v={siteViews} days={days} />
      </Section>

      <Section title="Google search">
        <SourceLine s={s.gsc} name="gsc" now={now} />
        <Metrics lines={[
          line('gsc', 'Clicks', 'clicks'),
          line('gsc', 'Impressions', 'impressions'),
          line('gsc', 'Click-through rate', 'clicks', { per: 'impressions', format: 'percent' }),
          line('gsc', 'Average position (weighted by impressions)', 'position_weight', { per: 'impressions', format: 'position', better: 'down' }),
        ]} />
        <Search title="Top pages" items={report.top('page', days).slice(0, 20)} label={path} />
        <Search title="Top queries" items={report.top('query', days).slice(0, 20)} />
        <div className="grid lg:grid-cols-2 gap-x-4">
          <Search title="Country" items={report.top('country', days).slice(0, 10)} label={country} />
          <Search title="Device" items={report.top('device', days)} label={d => d.charAt(0) + d.slice(1).toLowerCase()} />
        </div>
        <p className="text-xs text-stone-subtle">Final data only, in Pacific time. Google withholds rare queries, so the query list adds up to less than total clicks.</p>
      </Section>

      <Section title="Affiliate">
        <SourceLine s={s.ga4} name="ga4" now={now} />
        <SourceLine s={s.affiliate_clicks} name="affiliate_clicks" now={now} />
        <Metrics lines={[
          line('ga4', 'Views of pages with affiliate links', 'eligible_page_views'),
          line('affiliate_clicks', 'Clicks out to stores', 'clicks'),
        ]} />
        {clicksByPage.length > 0 && <Counts title="Clicks by page" unit="Clicks" items={clicksByPage} />}
        {clicksByStore.length > 0 && <Counts title="Clicks by store" unit="Clicks" items={clicksByStore} />}
        {eligible.length > 0 && <Counts title="Views by eligible page" unit="Views" items={eligible} />}
        <p className="text-xs text-stone-subtle mb-4">A click is not an order. Views come from Google Analytics and miss visitors who block it.</p>

        <h3 className="text-sm text-stone mb-2">Commission</h3>
        <SourceLine s={s.commissions} name="commissions" now={now} />
        <Table head={['Measure', `${days} days`]}>
          {accrued.length
            ? accrued.map(a => <tr key={a.key}><td className={`${td} text-stone`}>Accrued, {a.key}, as reported by Amazon</td><td className={`${td} text-right text-stone`}>{a.current.toFixed(2)}</td></tr>)
            : <tr><td className={`${td} text-stone`}>Accrued</td><td className={`${td} text-right text-stone-muted`}>Unavailable</td></tr>}
          <tr><td className={`${td} text-stone`}>Paid out</td><td className={`${td} text-right text-stone-muted`}>Unavailable: no payment feed exists</td></tr>
        </Table>
      </Section>

      <Section title="Leads and revenue">
        <SourceLine s={s.leads} name="leads" now={now} />
        <Metrics lines={[
          line('leads', 'Promotion enquiries', 'enquiries'),
          line('leads', 'Qualified leads', 'qualified'),
        ]} />
        <p className="text-xs text-stone-subtle mb-4">
          Qualified: asked about paid promotion and has been contacted, quoted, won or completed. Counted on the day of the enquiry, at its current status.
          {' '}{s.leads?.detail?.awaiting_review ?? '—'} enquiries are still marked new.
        </p>
        <SourceLine s={s.shop} name="shop" now={now} />
        <Metrics lines={[
          line('shop', 'Gross receipts', 'gross_receipts_pence', { format: 'pence' }),
          line('shop', 'Refunds', 'refunds_pence', { format: 'pence', better: 'down' }),
          line('shop', 'Paid orders', 'paid_orders'),
        ]} />
        <p className="text-xs text-stone-subtle mb-4">Live Stripe payments including delivery, before fees and refunds. Test-mode orders are left out.</p>
        <Table head={['Measure', 'Now']}>
          {['Active trials', 'Paid subscriptions'].map(m => (
            <tr key={m}><td className={`${td} text-stone`}>{m}</td><td className={`${td} text-right text-stone-muted`}>Not applicable: the site sells no trial or subscription</td></tr>
          ))}
        </Table>
      </Section>

      <Section title="Newsletter">
        <SourceLine s={s.subscribers} name="subscribers" now={now} />
        <SourceLine s={s.newsletter} name="newsletter" now={now} />
        <Metrics lines={[
          gaugeLine(index, daily, 'Active subscribers (latest count)', 'subscribers', 'active'),
          gaugeLine(index, daily, 'Awaiting confirmation (latest count)', 'subscribers', 'pending'),
          line('subscribers', 'Confirmed sign-ups', 'confirmed'),
          line('newsletter', 'Emails delivered', 'delivered'),
          line('newsletter', 'Unique clicks', 'unique_clicks'),
          line('newsletter', 'Total clicks', 'clicks'),
          line('newsletter', 'Unsubscribes', 'unsubscribes', { better: 'down' }),
        ]} />
        <p className="text-xs text-stone-subtle">Weekly issues only; one-off broadcasts go through Resend and are not included. Subscriber comparisons appear once 7 and 28 days of daily counts exist.</p>
      </Section>

      <Section title="Published content">
        <SourceLine s={s.content} name="content" now={now} />
        <Metrics lines={[line('content', 'Articles', 'articles'), line('content', 'Podcast profiles added', 'podcast_profiles')]} />
        {(s.content?.detail?.recent ?? []).length > 0 && (
          <details className="card px-4 py-3 text-sm">
            <summary className="cursor-pointer text-stone-muted">Articles from the last 56 days</summary>
            <ul className="mt-3 space-y-1">
              {s.content.detail.recent.map((p: any) => <li key={p.path} className="text-stone-muted">{day(p.date)} <Link href={p.path} className="text-stone hover:underline">{p.title}</Link></li>)}
            </ul>
          </details>
        )}
      </Section>

      <Section title="Technical SEO">
        <SourceLine s={s.technical_seo} name="technical_seo" now={now} />
        {seo.checks ? (
          <>
            <Table head={['Check', 'Result']}>
              {seo.checks.map((c: any) => <tr key={c.name}><td className={`${td} text-stone`}>{c.name}</td><td className={`${td} text-right ${c.ok ? 'text-emerald-400' : 'text-red-400'}`}>{c.ok ? 'Pass' : 'Fail'}</td></tr>)}
            </Table>
            <p className="text-xs text-stone-subtle mb-4">Sample of {num.format(seo.sampled)} from {num.format(seo.sitemap_urls)} sitemap pages. Half are fixed priority pages; the rest change daily.</p>
            {seo.issues.length > 0 && (
              <Table head={['Page with a problem', 'Problem']}>
                {seo.issues.map((i: any) => <tr key={i.path}><td className={`${td} text-stone`}>{i.path}</td><td className={`${td} text-right text-amber-300`}>{i.problems.join(', ')}</td></tr>)}
              </Table>
            )}
          </>
        ) : <Empty>No check has completed yet.</Empty>}

        <h3 className="text-sm text-stone mb-2">Google index status</h3>
        <SourceLine s={s.url_inspection} name="url_inspection" now={now} />
        {inspected.total > 0 && (
          <>
            <Table head={['Google’s status', 'Sampled pages']}>
              {inspected.verdicts.map(([v, n]) => <tr key={v}><td className={`${td} text-stone`}>{v}</td><td className={`${td} text-right text-stone`}>{num.format(n)}</td></tr>)}
            </Table>
            <p className="text-xs text-stone-subtle mb-4">
              A sample of {num.format(inspected.total)} sitemap pages, checked between {utc(inspected.oldest)} and {utc(inspected.newest)}. These are not Search Console’s page-indexing totals, which Google does not offer through its API.
            </p>
            {inspected.problems.length > 0 && (
              <Table head={['Sampled page not indexed', 'Status']}>
                {inspected.problems.map(p => <tr key={p.url}><td className={`${td} text-stone`}>{path(p.url)}</td><td className={`${td} text-right text-stone-muted`}>{p.coverage_state}</td></tr>)}
              </Table>
            )}
          </>
        )}
      </Section>

      <Section title="Work completed">
        <SourceLine s={s.tasks} name="tasks" now={now} />
        <Metrics lines={[line('tasks', 'Changes merged', 'merged_changes', { better: 'neutral' })]} />
        {tasks.jobs?.length > 0 && (
          <Table head={['Scheduled job', 'Latest result']}>
            {tasks.jobs.map((j: any) => (
              <tr key={j.name}><td className={`${td} text-stone`}><a href={j.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{j.name}</a></td>
                <td className={`${td} text-right ${j.conclusion === 'success' ? 'text-emerald-400' : 'text-red-400'}`}>{j.conclusion}, {utc(j.at)}</td></tr>
            ))}
          </Table>
        )}
        {tasks.merged?.length > 0 && (
          <details className="card px-4 py-3 text-sm">
            <summary className="cursor-pointer text-stone-muted">Latest {tasks.merged.length} merged changes</summary>
            <ul className="mt-3 space-y-1">
              {tasks.merged.map((p: any) => <li key={p.number} className="text-stone-muted">{utc(p.merged_at)} <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-stone hover:underline">#{p.number} {p.title}</a></li>)}
            </ul>
          </details>
        )}
      </Section>

      <Section title="Week by week">
        <SourceLine s={s.weekly_snapshot} name="weekly_snapshot" now={now} />
        <SourceLine s={s.drive_export} name="drive_export" now={now} />
        {report.weeks.length > 0 ? (
          <Table head={['Week', 'Search clicks', 'Affiliate clicks', 'Enquiries', 'Receipts', 'Refunds', 'Delivered', 'Articles', 'Status']}>
            {report.weeks.map(w => {
              const m = (source: string, metric: string, f: Format = 'number') => <td className={`${td} text-right text-stone-muted`}>{show(w.payload.metrics[source]?.[metric] ?? null, f)}</td>
              const missing = Object.keys(w.payload.gaps).map(g => SOURCE_LABELS[g] ?? g)
              return (
                <tr key={w.week_start}>
                  <td className={`${td} text-stone whitespace-nowrap`}>{span({ start: w.week_start, end: w.week_end })}</td>
                  {m('gsc', 'clicks')}{m('affiliate_clicks', 'clicks')}{m('leads', 'enquiries')}
                  {m('shop', 'gross_receipts_pence', 'pence')}{m('shop', 'refunds_pence', 'pence')}{m('newsletter', 'delivered')}{m('content', 'articles')}
                  <td className={`${td} text-right text-stone-muted`}>{w.status === 'provisional' ? 'Provisional' : missing.length ? <>Final, without {missing.join(', ')}</> : 'Final'}</td>
                </tr>
              )
            })}
          </Table>
        ) : <Empty>No completed week has been recorded yet.</Empty>}
      </Section>
    </div>
  )
}
