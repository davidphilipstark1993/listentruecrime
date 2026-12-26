import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { attachBookedSponsors, loadIssueSponsor, loadSiteSponsor } from '@/lib/promotion/newsletter-sponsor'

interface Props {
  params: Promise<{ id: string }>
}

// Explicit, separate action from the automated-discovery approve flow
// (app/api/newsletter-issues/[id]/approve). This is the "global newsletter
// approved for sending" gate for the manual weekly workflow — it does NOT
// generate content (the Sunday job does that), it only records that the
// curator has explicitly signed off, and only when exactly 5 submissions
// are individually approved.
export async function POST(_req: Request, { params }: Props) {
  const { id } = await params
  const cookieClient = await createClient()
  const { data: { user } } = await cookieClient.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await cookieClient.from('profiles').select('is_admin').eq('id', user.id).single()
  if (!profile?.is_admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const admin = createAdminClient()

  const { data: found } = await admin.from('newsletters').select('*').eq('id', id).single()
  if (!found) return NextResponse.json({ error: 'Newsletter not found' }, { status: 404 })
  if (found.status === 'sent') return NextResponse.json({ error: 'This issue has already been sent' }, { status: 409 })

  const { data: submissions } = await admin.from('newsletter_submissions').select('status').eq('newsletter_id', id)
  const approvedCount = (submissions ?? []).filter(s => s.status === 'approved').length

  if (approvedCount !== 5) {
    return NextResponse.json({ error: `Exactly 5 approved podcasts are required — currently ${approvedCount}` }, { status: 400 })
  }

  const newsletter = await attachBookedSponsors(admin, found) // a paid slot can't be forgotten
  const { problem } = await loadIssueSponsor(admin, newsletter)
  if (problem) return NextResponse.json({ error: `Sponsored slot: ${problem}. Remove or change it, then approve.` }, { status: 400 })

  // Chosen automatically, so if it can no longer run it is dropped automatically too
  const { problem: siteSponsorLeftOut } = await loadSiteSponsor(admin, newsletter)

  const { error } = await admin.from('newsletters').update({ status: 'approved', sending_started_at: null, ...(siteSponsorLeftOut ? { site_sponsor_ad_id: null } : {}) }).eq('id', id).neq('status', 'sent')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true, status: 'approved', siteSponsorLeftOut })
}
