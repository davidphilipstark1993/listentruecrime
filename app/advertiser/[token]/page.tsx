import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { PortalButton } from '@/components/promotion/portal-button'
import { formatCtr } from '@/lib/ads/stats'
import { CAMPAIGN_STATE_LABEL, campaignState, formatDay, formatPence, ukToday } from '@/lib/promotion/campaigns'
import { campaignPackage, PROMOTE_CONTACT_PATH } from '@/lib/promotion/packages'
import { campaignByToken, payable } from '@/lib/promotion/portal'
import { REPORT_NOTES, addMonths, byPlacement, getCampaignReport, monthRange } from '@/lib/promotion/report'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Your promotion', robots: { index: false, follow: false, noarchive: true }, referrer: 'no-referrer' }

const PAYMENT_LINE: Record<string, string> = {
  paid: 'Paid', pending: 'Waiting for payment', invoiced: 'Invoice sent', failed: 'Your last payment didn’t go through',
  cancelled: 'Subscription ended', waived: 'No charge', refunded: 'Refunded', disputed: 'On hold: the payment is disputed', none: 'Not paid yet',
}

export default async function AdvertiserPage({ params, searchParams }: { params: { token: string }; searchParams: { month?: string } }) {
  const db = createAdminClient()
  const c = await campaignByToken(db, params.token)
  if (!c) notFound()

  const state = campaignState(c)
  const amount = payable(c)
  const pkg = campaignPackage(c.package)
  const started = Boolean(c.starts_on && c.starts_on <= ukToday())
  const { month } = monthRange(searchParams.month)
  const report = started ? await getCampaignReport(db, c.id, month).catch(() => null) : null
  const monthName = new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const details: [string, string][] = [
    ['Package', pkg?.name ?? c.package],
    ['Status', CAMPAIGN_STATE_LABEL[state]],
    ...(c.starts_on && c.ends_on ? [['Dates', `${formatDay(c.starts_on)} to ${formatDay(c.ends_on)}`] as [string, string]] : c.requested_start_on ? [['Start you asked for', formatDay(c.requested_start_on)] as [string, string]] : []),
    ...(c.newsletter_issue_on ? [['Newsletter issue', formatDay(c.newsletter_issue_on)] as [string, string]] : []),
    ['Payment', `${PAYMENT_LINE[c.payment_status] ?? c.payment_status}${c.cancel_at_period_end ? '. Won’t renew' : ''}`],
  ]

  return (
    <>
      <Header />
      <main id="main-content" className="pt-24 pb-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <header>
            <h1 className="heading-display text-3xl sm:text-4xl mb-3">{c.name}</h1>
            <p className="text-stone-muted">Your private promotion page. Anyone with this link can open it, so please don’t share it publicly.</p>
          </header>

          <section aria-labelledby="campaign">
            <h2 id="campaign" className="font-serif text-xl text-stone mb-3">Your campaign</h2>
            <dl>
              {details.map(([k, v]) => (
                <div key={k} className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-white/[0.08] py-3 text-sm">
                  <dt className="text-stone-muted">{k}</dt><dd className="text-stone text-right">{v}</dd>
                </div>
              ))}
            </dl>
            {amount !== null && (
              <div className="mt-6">
                <p className="text-stone mb-1">{formatPence(amount)}{pkg?.billing === 'monthly' ? (c.package === 'featured' && amount < pkg.minPence ? ` for the first month, then ${formatPence(pkg.minPence)} a month` : ' a month') : ''}</p>
                <p className="text-stone-muted text-sm mb-4">
                  {pkg?.billing === 'monthly' ? 'Renews monthly until you cancel, which you can do here at any time. ' : 'A single payment. '}
                  We check every promotion before it runs, and refund in full if we can’t run yours.
                </p>
                <PortalButton primary endpoint={`/api/advertiser/${params.token}/pay`}>Pay securely with Stripe</PortalButton>
              </div>
            )}
            {c.stripe_subscription_id && c.stripe_customer_id && !c.cancelled_on && (
              <div className="mt-6">
                <PortalButton endpoint={`/api/advertiser/${params.token}/billing`}>Update card, see invoices or cancel</PortalButton>
                <p className="text-stone-subtle text-xs mt-2">If you cancel, your promotion runs until the end of the time you’ve paid for.</p>
              </div>
            )}
          </section>

          <section aria-labelledby="results">
            <div className="flex flex-wrap items-baseline justify-between gap-3 mb-3">
              <h2 id="results" className="font-serif text-xl text-stone">Results{started ? ` for ${monthName}` : ''}</h2>
              {started && (
                <nav aria-label="Report month" className="flex gap-5 text-sm">
                  {month > c.starts_on!.slice(0, 7) && <Link href={`?month=${addMonths(month, -1)}`} className="text-stone-muted hover:text-stone py-2">Earlier</Link>}
                  {month < ukToday().slice(0, 7) && <Link href={`?month=${addMonths(month, 1)}`} className="text-stone-muted hover:text-stone py-2">Later</Link>}
                </nav>
              )}
            </div>
            {!started ? <p className="text-stone-muted text-sm">Figures appear here once your promotion is running.</p>
              : !report ? <p role="alert" className="text-sm text-amber-300">The figures could not be loaded. Please reload the page.</p>
              : (
                <>
                  <table className="w-full text-sm">
                    <thead><tr className="text-left text-xs text-stone-subtle"><th scope="col" className="py-2 font-medium">Where</th><th scope="col" className="py-2 text-right font-medium">Seen</th><th scope="col" className="py-2 text-right font-medium">Clicks</th><th scope="col" className="py-2 text-right font-medium">Rate</th></tr></thead>
                    <tbody className="tabular-nums">
                      {byPlacement(report).map(p => (
                        <tr key={p.placement} className="border-t border-white/[0.06] text-stone-muted"><td className="py-2.5 pr-3">{p.label.replace(/^(Promoted|Site sponsor): /, '').replace(/^./, x => x.toUpperCase())}</td><td className="py-2.5 text-right">{p.impressions}</td><td className="py-2.5 text-right">{p.clicks}</td><td className="py-2.5 text-right">{formatCtr(p)}</td></tr>
                      ))}
                      <tr className="border-t border-white/[0.12] text-stone"><td className="py-2.5">All website placements</td><td className="py-2.5 text-right">{report.impressions}</td><td className="py-2.5 text-right">{report.clicks}</td><td className="py-2.5 text-right">{formatCtr(report)}</td></tr>
                    </tbody>
                  </table>
                  {report.newsletters.map(n => (
                    <p key={n.issue} className="text-sm text-stone-muted mt-3">Newsletter issue {n.issue}, sent {formatDay(ukToday(new Date(n.sentAt)))}: {n.clicks === null ? 'clicks weren’t recorded by our email provider' : `${n.clicks} ${n.clicks === 1 ? 'click' : 'clicks'}`}</p>
                  ))}
                </>
              )}
            <ul className="text-xs text-stone-subtle leading-relaxed mt-5 space-y-1.5">{REPORT_NOTES.map(n => <li key={n}>{n}</li>)}</ul>
          </section>

          <p className="text-sm text-stone-muted">
            Something not right? <Link href={PROMOTE_CONTACT_PATH} className="text-crimson hover:underline">Send us a message</Link> or email info@listentruecrime.com.
          </p>
        </div>
      </main>
      <Footer />
    </>
  )
}
