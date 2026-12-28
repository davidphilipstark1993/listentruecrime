import Link from 'next/link'
import { requireAdminPage } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { STAGE_LABEL, type Stage } from '@/lib/crm/prospects'
import { operationalProblems } from '@/lib/ops/weekly-report'
import { formatDay, formatPence } from '@/lib/promotion/campaigns'
import { loadRevenue, MRR_MILESTONES, MRR_TARGET_PENCE } from '@/lib/promotion/revenue'

export const metadata = { title: 'Revenue' }
export const dynamic = 'force-dynamic'

const th = 'py-2 pr-4 text-left text-xs font-medium text-stone-subtle'
const thr = 'py-2 pl-4 text-right text-xs font-medium text-stone-subtle'
const td = 'py-2 pr-4 text-sm text-stone-muted'
const tdr = 'py-2 pl-4 text-sm text-right tabular-nums text-stone'

export default async function RevenuePage() {
  await requireAdminPage()
  const db = createAdminClient()
  const now = new Date()
  let r
  try {
    r = await loadRevenue(db, now)
  } catch (err) {
    return (
      <div className="p-8 max-w-3xl">
        <h1 className="heading-display text-2xl mb-3">Revenue</h1>
        <p role="alert" className="text-amber-300 text-sm">The figures could not be read, so none are shown: {err instanceof Error ? err.message : 'unknown error'}. If this mentions a missing table or column, migration 053 has not been applied.</p>
      </div>
    )
  }
  const problems = await operationalProblems(db, now, r).catch(() => ['The problem checks could not run'])
  const facts: [string, string, string?][] = [
    ['Annual run rate', formatPence(r.arrPence), 'MRR × 12'],
    ['MRR after intro prices and booked cancellations', formatPence(r.nextMrrPence)],
    ['Active subscriptions', String(r.activeSubscriptions)],
    ['Paying customers', String(r.payingCustomers), 'Includes one-off bookings still running'],
    ['Collected, last 7 days', formatPence(r.collected.last7)],
    ['Collected this month', formatPence(r.collected.month), `One-off ${formatPence(r.oneOffMonthPence)}, refunds ${formatPence(r.refundsMonthPence)}`],
    ['Collected, all time', formatPence(r.collected.allTime)],
    ['New subscriptions this month', String(r.newSubscriptionsMonth)],
    ['Cancellations this month', String(r.cancellationsMonth), r.churnPercent === null ? 'Churn: no subscribers when the month began' : `Churn ${r.churnPercent}%`],
    ['Pipeline', `${r.pipeline.openCount} open, ${formatPence(r.pipeline.valuePence)}`, 'Estimates, never counted as revenue'],
    ['Affiliate commission', r.affiliate.value ?? 'Not available', r.affiliate.note],
    ['Google ad revenue', r.adRevenue.value ?? 'Not available', r.adRevenue.note],
  ]
  return (
    <div className="p-6 lg:p-8 max-w-5xl space-y-10">
      <header>
        <h1 className="heading-display text-2xl mb-1">Revenue</h1>
        <p className="text-sm text-stone-muted">Counted from payments Stripe confirmed and transfers recorded here. Test payments, proposals and unpaid bills are never included.</p>
      </header>

      <section aria-labelledby="mrr">
        <h2 id="mrr" className="text-sm text-stone-muted">Monthly recurring revenue</h2>
        <p className="font-serif text-5xl text-stone tabular-nums my-2">{formatPence(r.mrrPence)}</p>
        <div role="progressbar" aria-valuenow={Math.min(100, r.targetPercent)} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to £1,000 a month" className="h-2 rounded-full bg-white/10 overflow-hidden max-w-xl">
          <div className="h-full bg-crimson" style={{ width: `${Math.min(100, r.targetPercent)}%` }} />
        </div>
        <p className="text-sm text-stone-muted mt-2">{r.targetPercent}% of {formatPence(MRR_TARGET_PENCE)}{r.nextMilestone && (r.nextMilestone.shortfallPence ? `. ${formatPence(r.nextMilestone.shortfallPence)} short of the ${formatDay(r.nextMilestone.by)} milestone` : `. The ${formatDay(r.nextMilestone.by)} milestone is met`)}</p>
        <table className="mt-4 max-w-xl w-full">
          <thead><tr><th scope="col" className={th}>Milestone</th><th scope="col" className={thr}>MRR needed</th></tr></thead>
          <tbody>{MRR_MILESTONES.map(m => <tr key={m.by} className="border-t border-white/[0.06]"><td className={td}>{formatDay(m.by)}</td><td className={tdr}>{formatPence(m.pence)}</td></tr>)}</tbody>
        </table>
      </section>

      <section aria-labelledby="todo">
        <h2 id="todo" className="font-serif text-lg text-stone mb-2">Needs attention</h2>
        {problems.length ? <ul className="space-y-1.5 text-sm text-amber-300 list-disc pl-5">{problems.map(p => <li key={p}>{p}</li>)}</ul> : <p className="text-sm text-stone-muted">Nothing at the moment.</p>}
      </section>

      <section aria-labelledby="figures">
        <h2 id="figures" className="font-serif text-lg text-stone mb-2">Figures</h2>
        <dl className="grid sm:grid-cols-2 gap-x-10">
          {facts.map(([k, v, note]) => (
            <div key={k} className="border-t border-white/[0.06] py-3 flex justify-between gap-4">
              <dt className="text-sm text-stone-muted">{k}{note && <span className="block text-xs text-stone-subtle mt-0.5">{note}</span>}</dt>
              <dd className="text-sm text-stone text-right tabular-nums shrink-0">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {r.outstanding.length > 0 && (
        <section aria-labelledby="owed">
          <h2 id="owed" className="font-serif text-lg text-stone mb-2">Outstanding payments</h2>
          <table className="w-full"><tbody>{r.outstanding.map(o => <tr key={o.id} className="border-t border-white/[0.06]"><td className={td}><Link href={`/admin/campaigns/${o.id}`} className="underline hover:text-stone">{o.name}</Link></td><td className={td}>{o.reason}</td><td className={tdr}>{formatPence(o.pence)}</td></tr>)}</tbody></table>
        </section>
      )}

      <section aria-labelledby="products" className="overflow-x-auto">
        <h2 id="products" className="font-serif text-lg text-stone mb-2">By product</h2>
        <table className="w-full min-w-[480px]">
          <thead><tr><th scope="col" className={th}>Product</th><th scope="col" className={thr}>MRR</th><th scope="col" className={thr}>This month</th><th scope="col" className={thr}>All time</th></tr></thead>
          <tbody>{r.byProduct.map(p => <tr key={p.product} className="border-t border-white/[0.06]"><td className={td}>{p.name}</td><td className={tdr}>{formatPence(p.mrrPence)}</td><td className={tdr}>{formatPence(p.monthPence)}</td><td className={tdr}>{formatPence(p.allTimePence)}</td></tr>)}</tbody>
        </table>
      </section>

      <section aria-labelledby="pipeline">
        <h2 id="pipeline" className="font-serif text-lg text-stone mb-2">Pipeline <Link href="/admin/crm" className="text-sm font-sans text-crimson hover:underline ml-2">Open the CRM</Link></h2>
        <table className="w-full max-w-xl"><tbody>{r.pipeline.byStage.map(s => <tr key={s.stage} className="border-t border-white/[0.06]"><td className={td}>{STAGE_LABEL[s.stage as Stage]}</td><td className={tdr}>{s.count}</td><td className={tdr}>{formatPence(s.valuePence)}</td></tr>)}</tbody></table>
      </section>

      <section aria-labelledby="inventory" className="overflow-x-auto">
        <h2 id="inventory" className="font-serif text-lg text-stone mb-1">Advertising space today</h2>
        <p className="text-sm text-stone-muted mb-2">Campaigns sharing a slot are shown in turn, with an equal chance on every page view.</p>
        <table className="w-full min-w-[480px]">
          <thead><tr><th scope="col" className={th}>Slot</th><th scope="col" className={thr}>Booked</th><th scope="col" className={thr}>Free</th><th scope="col" className={`${th} pl-4`}>Campaigns</th></tr></thead>
          <tbody>{r.inventory.map(s => <tr key={s.key} className="border-t border-white/[0.06] align-top"><td className={td}>{s.label}</td><td className={tdr}>{s.booked}</td><td className={tdr}>{s.free}</td><td className={`${td} pl-4`}>{s.campaigns.join(', ') || 'None'}</td></tr>)}</tbody>
        </table>
        <p className="text-sm text-stone-muted mt-3">Newsletter promotion slot (one per issue): {r.newsletterIssuesBooked.length ? `booked for ${r.newsletterIssuesBooked.map(formatDay).join(', ')}` : 'no Sundays booked yet'}.</p>
      </section>
    </div>
  )
}
