import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdminPage } from '@/lib/supabase/admin-auth'
import { AD_PLACEMENTS } from '@/lib/ads/placements'
import { promotionInterestLabel } from '@/lib/promotion/packages'
import { loadPlacedAds } from '@/lib/promotion/inventory'
import { CAMPAIGN_STATE_LABEL, PAYMENT_LABEL, campaignState, formatDay, type CampaignState, type PromotionCampaign } from '@/lib/promotion/campaigns'

export const dynamic = 'force-dynamic'

const TONE: Partial<Record<CampaignState, string>> = {
  live: 'bg-emerald-500/10 text-emerald-400',
  scheduled: 'bg-sky-500/10 text-sky-300',
  agreed: 'bg-sky-500/10 text-sky-300',
  offer_sent: 'bg-amber-500/10 text-amber-400',
  paused: 'bg-amber-500/10 text-amber-400',
}

export default async function AdminCampaignsPage() {
  await requireAdminPage()
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('promotion_campaigns')
    .select('*, podcast:podcasts(title, slug)')
    .order('created_at', { ascending: false })
  const campaigns = (data ?? []) as unknown as (PromotionCampaign & { podcast: { title: string; slug: string } | null })[]
  const placed = error ? [] : await loadPlacedAds(admin).catch(() => [])

  return (
    <div className="p-6 lg:p-8 max-w-6xl">
      <h1 className="heading-display text-2xl mb-1">Promotion campaigns</h1>
      <p className="text-sm text-stone-muted mb-6">
        What was agreed, what is running and how it did. Start a new one from a{' '}
        <Link href="/admin/promotion-enquiries" className="underline hover:text-stone">promotion enquiry</Link>. Nothing here sends email, bills anyone or changes a review or score.
      </p>

      {error && <p role="alert" className="card p-4 mb-6 text-amber-400 text-sm">Could not load campaigns: {error.message}. If the table is missing, run supabase/migrations/044_promotion_campaigns.sql.</p>}

      <div className="card overflow-x-auto mb-8">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/[0.06] text-left text-stone-subtle text-xs">
              {['Campaign', 'Package', 'Status', 'Agreed dates', 'Payment'].map(h => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {campaigns.map(c => {
              const state = campaignState(c)
              return (
                <tr key={c.id} className="align-top">
                  <td className="px-4 py-3">
                    <Link href={`/admin/campaigns/${c.id}`} className="text-stone hover:text-crimson font-medium">{c.name}</Link>
                    <p className="text-xs text-stone-subtle">{c.podcast ? `/podcasts/${c.podcast.slug}` : 'No listing linked'}{c.is_trial && ' · Trial'}</p>
                  </td>
                  <td className="px-4 py-3 text-stone-muted text-xs">{promotionInterestLabel(c.package)}</td>
                  <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full whitespace-nowrap ${TONE[state] ?? 'bg-white/5 text-stone-subtle'}`}>{CAMPAIGN_STATE_LABEL[state]}</span></td>
                  <td className="px-4 py-3 text-stone-muted text-xs whitespace-nowrap">{c.starts_on || c.ends_on ? `${formatDay(c.starts_on)} to ${formatDay(c.ends_on)}` : 'Not agreed'}</td>
                  <td className="px-4 py-3 text-stone-muted text-xs">{PAYMENT_LABEL[c.payment_status]}</td>
                </tr>
              )
            })}
            {!campaigns.length && !error && <tr><td colSpan={5} className="px-4 py-8 text-center text-stone-subtle text-sm">No campaigns yet.</td></tr>}
          </tbody>
        </table>
      </div>

      <section className="card p-5">
        <h2 className="text-sm font-medium text-stone mb-1">Promoted slots</h2>
        <p className="text-xs text-stone-subtle mb-4">Each slot holds one advert at a time. A campaign reserves its slots once it is agreed and has dates.</p>
        <ul className="space-y-3">
          {AD_PLACEMENTS.filter(p => p.promoted).map(p => {
            const booked = placed.filter(a => a.placements.includes(p.key) && a.campaign && ['scheduled', 'live', 'agreed', 'paused'].includes(campaignState(a.campaign)))
            return (
              <li key={p.key} className="text-sm">
                <span className="text-stone">{p.label}</span>
                <span className="block text-xs text-stone-muted">
                  {booked.length ? booked.map(a => `${a.campaign!.name} (${formatDay(a.campaign!.starts_on)} to ${formatDay(a.campaign!.ends_on)})`).join('; ') : 'Free'}
                </span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
