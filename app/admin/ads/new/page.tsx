import { notFound } from 'next/navigation'
import { AdForm } from '@/components/admin/ad-form'
import { createAdminClient } from '@/lib/supabase/admin'
import { stripHtml } from '@/lib/utils'
import { UUID_RE } from '@/lib/promotion/ids'

export const dynamic = 'force-dynamic'

// /admin/ads/new makes a house advert; ?campaign=<id> makes one for a promotion campaign.
export default async function NewAdPage({ searchParams }: { searchParams: { campaign?: string } }) {
  const campaignId = searchParams.campaign
  if (campaignId) {
    if (!UUID_RE.test(campaignId)) notFound()
    const admin = createAdminClient()
    const { data: campaign } = await admin.from('promotion_campaigns').select('id, name, podcast_id').eq('id', campaignId).maybeSingle()
    if (!campaign) notFound()
    const { data: podcast } = campaign.podcast_id
      ? await admin.from('podcasts').select('title, description, website_url').eq('id', campaign.podcast_id).maybeSingle()
      : { data: null }
    const blurb = stripHtml(podcast?.description ?? '').trim()
    return (
      <div className="p-6 lg:p-8 max-w-7xl">
        <h1 className="heading-display text-2xl mb-6">New campaign advert</h1>
        <AdForm
          campaign={{ id: campaign.id, name: campaign.name }}
          defaults={{
            title: (podcast?.title ?? campaign.name).slice(0, 80),
            description: blurb.length > 220 ? `${blurb.slice(0, 217).trimEnd()}…` : blurb,
            destination_url: podcast?.website_url ?? '',
          }}
        />
      </div>
    )
  }
  return (
    <div className="p-6 lg:p-8 max-w-7xl">
      <h1 className="heading-display text-2xl mb-6">New advert</h1>
      <AdForm />
    </div>
  )
}
