import type { SupabaseClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { campaignSchema, type CampaignInput } from './campaign-schema'
import type { PromotionCampaign } from './campaigns'
import { findConflicts, loadPlacedAds } from './inventory'

type Columns = Omit<CampaignInput, 'podcast'> & { podcast_id: string | null }

const bad = (error: string, fieldErrors?: Record<string, string[]>, status = 400) =>
  ({ error: NextResponse.json({ error, fieldErrors }, { status }), columns: null })

/** Validates a campaign form post and turns it into table columns. Shared by create and update. */
export async function parseCampaign(admin: SupabaseClient, body: unknown): Promise<{ error: NextResponse; columns: null } | { error: null; columns: Columns }> {
  const parsed = campaignSchema.safeParse(body)
  if (!parsed.success) return bad('Please check the highlighted fields', parsed.error.flatten().fieldErrors as Record<string, string[]>)
  const { podcast: slug, ...fields } = parsed.data

  let podcastId: string | null = null
  if (slug) {
    const { data: podcast } = await admin.from('podcasts').select('id, is_published').eq('slug', slug).maybeSingle()
    if (!podcast) return bad('Please check the highlighted fields', { podcast: ['No podcast listing has that address. Add the listing first.'] })
    if (fields.status === 'active' && !podcast.is_published) {
      return bad('Please check the highlighted fields', { podcast: ['That listing is not published, so its campaign cannot run yet.'] })
    }
    podcastId = podcast.id
  }
  return { error: null, columns: { ...fields, podcast_id: podcastId } }
}

/** A 409 response when the campaign's adverts would overbook a slot, otherwise null. */
export async function campaignConflict(admin: SupabaseClient, id: string, columns: Pick<PromotionCampaign, 'name' | 'status' | 'starts_on' | 'ends_on' | 'podcast_id'>): Promise<NextResponse | null> {
  const ads = await loadPlacedAds(admin)
  const placements = ads.filter(a => a.campaign_id === id).flatMap(a => a.placements)
  const conflicts = findConflicts({ campaign: { id, ...columns }, placements }, ads)
  return conflicts.length ? NextResponse.json({ error: conflicts.join(' ') }, { status: 409 }) : null
}
