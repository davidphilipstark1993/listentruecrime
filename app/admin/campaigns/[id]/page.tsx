import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Download, Plus } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdminPage } from '@/lib/supabase/admin-auth'
import { AdRowActions } from '@/components/admin/ad-row-actions'
import { CampaignForm } from '@/components/admin/campaign-form'
import { CampaignPreview } from '@/components/admin/campaign-preview'
import { getPlacement } from '@/lib/ads/placements'
import { toPublicAd } from '@/lib/ads/queries'
import { adStatus } from '@/lib/ads/schedule'
import { formatCtr } from '@/lib/ads/stats'
import type { Ad } from '@/lib/ads/types'
import { CAMPAIGN_STATE_LABEL, campaignState, formatDay, formatPence, ukToday, type PromotionCampaign } from '@/lib/promotion/campaigns'
import { ActionButton, ActionForm, CopyButton } from '@/components/admin/action-form'
import { campaignPayments, isVerified } from '@/lib/promotion/ledger'
import { advertiserLink } from '@/lib/promotion/payments'
import { payable } from '@/lib/promotion/portal'
import { UUID_RE } from '@/lib/promotion/ids'
import { REPORT_NOTES, addMonths, byPlacement, getCampaignReport, monthRange } from '@/lib/promotion/report'

export const dynamic = 'force-dynamic'

const MONEY_LABEL = { payment: 'Payment', refund: 'Refund', dispute: 'Disputed', dispute_won: 'Dispute won' }

type Row = PromotionCampaign & {
  podcast: { title: string; slug: string; is_published: boolean } | null
  enquiry: { name: string; email: string; podcast_name: string; created_at: string } | null
}

export default async function CampaignPage({ params, searchParams }: { params: { id: string }; searchParams: { month?: string } }) {
  await requireAdminPage()
  if (!UUID_RE.test(params.id)) notFound()
  const admin = createAdminClient()
  const [{ data }, { data: adRows }] = await Promise.all([
    admin
      .from('promotion_campaigns')
      .select('*, podcast:podcasts(title, slug, is_published), enquiry:podcast_promotion_enquiries(name, email, podcast_name, created_at)')
      .eq('id', params.id)
      .maybeSingle(),
    admin.from('ads').select('*').eq('campaign_id', params.id).order('created_at', { ascending: true }),
  ])
  if (!data) notFound()
  const campaign = data as unknown as Row
  const ads = (adRows ?? []) as Ad[]
  const state = campaignState(campaign)
  const current = ads.filter(a => !a.archived_at)

  const { month } = monthRange(searchParams.month)
  const payments = await campaignPayments(admin, campaign.id).catch(() => null)
  const report = await getCampaignReport(admin, campaign.id, month).catch(() => null)

  // Things an admin would want to know before or while this runs
  const warnings = [
    !campaign.podcast && campaign.package !== 'site_sponsor' && 'No podcast listing is linked. Add the podcast to the directory first; the listing is free and separate from this campaign.',
    campaign.podcast && !campaign.podcast.is_published && 'The linked listing is not published.',
    ['scheduled', 'live'].includes(state) && !current.some(a => a.is_active) && 'No active adverts, so nothing is showing.',
    ['scheduled', 'live'].includes(state) && !campaign.is_trial && ['none', 'invoiced'].includes(campaign.payment_status) && 'No payment has been recorded.',
    state === 'ended' && 'The agreed dates have passed and nothing is showing. Mark it Completed, or agree new dates with the owner.',
  ].filter((w): w is string => Boolean(w))

  return (
    <div className="p-6 lg:p-8 max-w-5xl space-y-8">
      <header>
        <Link href="/admin/campaigns" className="text-xs text-stone-muted hover:text-stone">← All campaigns</Link>
        <h1 className="heading-display text-2xl mt-2 mb-1">{campaign.name}</h1>
        <p className="text-sm text-stone-muted">
          {CAMPAIGN_STATE_LABEL[state]}
          {campaign.starts_on && campaign.ends_on && ` · ${formatDay(campaign.starts_on)} to ${formatDay(campaign.ends_on)}`}
          {campaign.is_trial && ' · Trial'}
          {campaign.agreed_price_pence !== null && ` · ${formatPence(campaign.agreed_price_pence)}`}
        </p>
        {campaign.enquiry && (
          <p className="text-xs text-stone-subtle mt-1">
            From {campaign.enquiry.name}&apos;s <Link href="/admin/promotion-enquiries" className="underline hover:text-stone">enquiry</Link> of {formatDay(campaign.enquiry.created_at.slice(0, 10))}
            {campaign.podcast && <> · <Link href={`/podcasts/${campaign.podcast.slug}`} target="_blank" className="underline hover:text-stone">View listing</Link></>}
          </p>
        )}
        {warnings.map(w => <p key={w} className="text-xs text-amber-400 mt-2">{w}</p>)}
      </header>

      <section className="card p-5 space-y-4">
        <h2 className="text-sm font-medium text-stone">Payment and launch</h2>
        {payments === null ? <p role="alert" className="text-sm text-amber-400">Payments could not be read.</p>
          : payments.length ? (
            <ul className="text-sm text-stone-muted">{payments.map(p => <li key={p.external_id} className="flex justify-between gap-4 border-t border-white/[0.05] py-2"><span>{formatDay(p.occurred_at.slice(0, 10))}: {MONEY_LABEL[p.kind]}{!isVerified(p) && ' (test, not counted)'}{p.note && `, ${p.note}`}</span><span className="tabular-nums text-stone">{p.kind === 'refund' || p.kind === 'dispute' ? '−' : ''}{formatPence(p.amount_pence)}</span></li>)}</ul>
          ) : <p className="text-sm text-stone-muted">No money received yet.</p>}
        <div className="flex flex-wrap gap-2">
          {['booked', 'agreed'].includes(campaign.status) && (
            <ActionButton endpoint={`/api/admin/campaigns/${campaign.id}/launch`} done="Launched. The advertiser has been emailed." className="btn-primary text-xs"
              confirm={`Launch ${campaign.name}? Have you checked it suits the site? Its adverts go live on the start date and the advertiser is emailed.`}>Launch</ActionButton>
          )}
          {campaign.advertiser_token && <CopyButton text={advertiserLink(campaign.advertiser_token)}>Copy the advertiser’s private link</CopyButton>}
        </div>
        <p className="text-xs text-stone-subtle">The private link shows results and billing. {payable(campaign) !== null ? `It also lets them pay ${formatPence(payable(campaign)!)} by card now.` : 'For an unpaid offer with an agreed price it also takes the payment.'}</p>
        <details>
          <summary className="cursor-pointer text-sm text-stone-muted">Record a bank transfer</summary>
          <div className="mt-4"><ActionForm endpoint={`/api/admin/campaigns/${campaign.id}/payment`} submit="Record transfer" done="Transfer recorded" resets fields={[
            { name: 'amount_pence', label: 'Amount received (£)', type: 'pounds', required: true },
            { name: 'received_on', label: 'Received on', type: 'date', required: true },
            { name: 'reference', label: 'Bank reference', required: true, wide: true, help: 'Only once it is in the account. Card payments record themselves.' },
          ]} /></div>
        </details>
      </section>

      <section>
        <div className="flex items-center justify-between gap-4 mb-3">
          <h2 className="text-sm font-medium text-stone">Placements</h2>
          <Link href={`/admin/ads/new?campaign=${campaign.id}`} className="btn-outline text-xs"><Plus size={14} /> Add advert</Link>
        </div>
        {ads.length === 0 && <p className="card p-5 text-sm text-stone-subtle">No adverts yet. Add one to choose its artwork, wording and slots.</p>}
        <ul className="space-y-3">
          {ads.map(ad => (
            <li key={ad.id} className="card p-4">
              <p className="text-sm text-stone font-medium">{ad.title} <span className="text-xs text-stone-subtle font-normal">· {ad.archived_at ? 'Archived' : ad.is_active ? 'On' : 'Off'}</span></p>
              <p className="text-xs text-stone-muted my-1.5">{ad.placements.map(k => getPlacement(k)?.label ?? k).join(' · ')}</p>
              <AdRowActions id={ad.id} title={ad.title} status={adStatus(ad)} isActive={ad.is_active} canDelete={false} />
            </li>
          ))}
        </ul>
        {current.length > 0 && (
          <div className="mt-5">
            <h2 className="text-sm font-medium text-stone mb-3">Preview</h2>
            <CampaignPreview items={current.flatMap(ad => ad.placements.map(placement => ({ ad: toPublicAd(ad, placement), placement })))} />
          </div>
        )}
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-sm font-medium text-stone">
            Report for {new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
          </h2>
          <div className="flex items-center gap-4 text-xs">
            <Link href={`?month=${addMonths(month, -1)}`} className="text-stone-muted hover:text-stone">← Earlier</Link>
            {month < ukToday().slice(0, 7) && <Link href={`?month=${addMonths(month, 1)}`} className="text-stone-muted hover:text-stone">Later →</Link>}
            <a href={`/api/admin/campaigns/${campaign.id}/report?month=${month}`} download className="btn-outline text-xs"><Download size={14} /> Export CSV</a>
          </div>
        </div>
        {!report ? (
          <p role="alert" className="text-sm text-amber-400">The report could not be loaded. Reload the page to try again.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-stone-subtle"><tr><th className="py-2 font-medium">Placement</th><th className="py-2 text-right font-medium">Impressions</th><th className="py-2 text-right font-medium">Clicks</th><th className="py-2 text-right font-medium">Click rate</th></tr></thead>
              <tbody className="tabular-nums">
                {byPlacement(report).map(p => (
                  <tr key={p.placement} className="border-t border-white/[0.05]"><td className="py-2 text-stone-muted">{p.label}</td><td className="py-2 text-right">{p.impressions}</td><td className="py-2 text-right">{p.clicks}</td><td className="py-2 text-right">{formatCtr(p)}</td></tr>
                ))}
                <tr className="border-t border-white/[0.05] text-stone"><td className="py-2">All website placements</td><td className="py-2 text-right">{report.impressions}</td><td className="py-2 text-right">{report.clicks}</td><td className="py-2 text-right">{formatCtr(report)}</td></tr>
              </tbody>
            </table>
            {report.newsletters.map(n => (
              <p key={n.issue} className="text-xs text-stone-muted mt-2">Newsletter issue #{n.issue}, sent {formatDay(ukToday(new Date(n.sentAt)))}: {n.clicks === null ? 'clicks not recorded by the email provider' : `${n.clicks} clicks`}</p>
            ))}
          </div>
        )}
        <ul className="text-2xs text-stone-subtle mt-4 space-y-1">{REPORT_NOTES.map(n => <li key={n}>{n}</li>)}</ul>
      </section>

      <section>
        <h2 className="text-sm font-medium text-stone mb-3">Campaign details</h2>
        <CampaignForm key={campaign.updated_at} id={campaign.id} enquiryId={campaign.enquiry_id} initial={{ ...campaign, podcast_slug: campaign.podcast?.slug ?? '' }} />
      </section>
    </div>
  )
}
