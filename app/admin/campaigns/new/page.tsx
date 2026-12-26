import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdminPage } from '@/lib/supabase/admin-auth'
import { CampaignForm } from '@/components/admin/campaign-form'
import { CAMPAIGN_PACKAGE_IDS } from '@/lib/promotion/packages'
import { slugify } from '@/lib/utils'
import { UUID_RE } from '@/lib/promotion/ids'

export const dynamic = 'force-dynamic'

export default async function NewCampaignPage({ searchParams }: { searchParams: { enquiry?: string } }) {
  await requireAdminPage()
  const enquiryId = searchParams.enquiry ?? ''
  if (!UUID_RE.test(enquiryId)) notFound()
  const admin = createAdminClient()
  const { data: enquiry } = await admin.from('podcast_promotion_enquiries').select('id, podcast_name, package_interest').eq('id', enquiryId).maybeSingle()
  if (!enquiry) notFound()
  const { data: podcast } = await admin.from('podcasts').select('slug').eq('slug', slugify(enquiry.podcast_name)).maybeSingle()

  return (
    <div className="p-6 lg:p-8 max-w-4xl">
      <h1 className="heading-display text-2xl mb-1">New campaign</h1>
      <p className="text-sm text-stone-muted mb-6">From the enquiry for {enquiry.podcast_name}.</p>
      <CampaignForm
        enquiryId={enquiry.id}
        initial={{
          name: enquiry.podcast_name,
          podcast_slug: podcast?.slug ?? '',
          package: CAMPAIGN_PACKAGE_IDS.find(id => id === enquiry.package_interest),
        }}
      />
    </div>
  )
}
