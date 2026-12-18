import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { BASE } from '@/lib/seo/config'
import { getStripe, stripeConfigured } from '@/lib/shop/stripe'
import { buildCheckoutSessionParams, checkoutSchema, packageOrThrow, parsePodcastReference } from '@/lib/promotion/checkout'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// "Book & Pay Now" on /promote-your-podcast.
//  1. Validates the form (price comes from lib/promotion/packages.ts, never the body).
//  2. Saves the lead (podcast_promotion_enquiries) and a pending campaign.
//  3. Creates a Stripe Checkout Session tagged with the campaign id and
//     returns its URL. Payment is confirmed only by the signed webhook.

const GENERIC_ERROR = 'Sorry, we could not start the checkout. Please try again, or use “Ask a question” and we’ll sort it by email.'

export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const parsed = checkoutSchema().safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please check the highlighted fields', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 400 })
  }
  const input = parsed.data
  if (!stripeConfigured()) {
    console.error('Promotion checkout: STRIPE_SECRET_KEY is not set')
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 503 })
  }

  const pkg = packageOrThrow(input.package)
  const ref = parsePodcastReference(input.podcast_ref)
  const db = createAdminClient()

  let podcastId: string | null = null
  if (ref.slug) {
    const { data } = await db.from('podcasts').select('id').eq('slug', ref.slug).maybeSingle()
    if (!data) {
      return NextResponse.json({
        error: 'Please check the highlighted fields',
        fieldErrors: { podcast_ref: ['We couldn’t find that podcast on ListenTrueCrime. Enter your website address instead.'] },
      }, { status: 400 })
    }
    podcastId = data.id
  }

  const note = `Self-serve booking (Book & Pay Now): ${pkg.name}, ${pkg.price}. Preferred start ${input.start_date}.`
  const { data: enquiry, error: enquiryError } = await db
    .from('podcast_promotion_enquiries')
    .insert({
      name: input.contact_name,
      email: input.email,
      podcast_name: input.podcast_name,
      podcast_website: ref.website ?? (ref.slug ? `${BASE}/podcasts/${ref.slug}` : null),
      package_interest: pkg.id,
      message: note,
      newsletter_opt_in: false,
    })
    .select('id')
    .single()
  if (enquiryError || !enquiry) {
    console.error('Promotion checkout: enquiry insert failed:', enquiryError?.message)
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 })
  }

  const { data: campaign, error: campaignError } = await db
    .from('promotion_campaigns')
    .insert({
      name: input.podcast_name,
      enquiry_id: enquiry.id,
      podcast_id: podcastId,
      package: pkg.id,
      status: 'pending_payment',
      payment_status: 'pending',
      agreed_price_pence: pkg.pricePence,
      requested_start_on: input.start_date,
      admin_notes: note,
    })
    .select('id')
    .single()
  if (campaignError || !campaign) {
    console.error('Promotion checkout: campaign insert failed (is migration 050 applied?):', campaignError?.message)
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 })
  }

  try {
    const session = await getStripe().checkout.sessions.create(
      buildCheckoutSessionParams({ base: BASE, campaignId: campaign.id, input }),
      { idempotencyKey: `promote-checkout-${campaign.id}` },
    )
    await db.from('promotion_campaigns').update({ stripe_checkout_session_id: session.id }).eq('id', campaign.id)
    if (!session.url) throw new Error('Stripe returned no checkout URL')
    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error('Promotion checkout: Stripe session failed:', err instanceof Error ? err.message : err)
    await db.from('promotion_campaigns')
      .update({ status: 'cancelled', payment_status: 'none', admin_notes: `${note}\nCheckout could not be started; nothing was charged.` })
      .eq('id', campaign.id)
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 502 })
  }
}
