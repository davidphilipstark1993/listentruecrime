import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { slugify } from '@/lib/utils'
import { getCampaignReport, reportCsv } from '@/lib/promotion/report'
import type { PromotionCampaign } from '@/lib/promotion/campaigns'
import { UUID_RE } from '@/lib/promotion/ids'

interface Props { params: Promise<{ id: string }> }

// GET ?month=YYYY-MM: the monthly report as a CSV download. Admin only.
export async function GET(req: Request, { params }: Props) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError

  const { id } = await params
  if (!UUID_RE.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const admin = createAdminClient()
  const { data: campaign } = await admin.from('promotion_campaigns').select('*').eq('id', id).maybeSingle()
  if (!campaign) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const { data: podcast } = campaign.podcast_id
    ? await admin.from('podcasts').select('title').eq('id', campaign.podcast_id).maybeSingle()
    : { data: null }

  try {
    const report = await getCampaignReport(admin, id, new URL(req.url).searchParams.get('month'))
    return new NextResponse(reportCsv(campaign as PromotionCampaign, podcast?.title ?? null, report), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="promotion-report-${slugify(campaign.name) || 'campaign'}-${report.month}.csv"`,
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Report failed' }, { status: 500 })
  }
}
