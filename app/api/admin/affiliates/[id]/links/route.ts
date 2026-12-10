import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { requireAdmin } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { affiliateProductLinkSchema } from '@/lib/affiliates/schema'

interface Props {
  params: Promise<{ id: string }>
}

// GET: per-marketplace links for this product (migration 039).
export async function GET(_req: Request, { params }: Props) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError

  const { id } = await params
  const admin = createAdminClient()
  const { data, error } = await admin
    .from('affiliate_product_links')
    .select('*')
    .eq('product_id', id)
    .order('marketplace', { ascending: true })
  if (error) {
    return NextResponse.json(
      { error: 'Marketplace links are unavailable — run supabase/migrations/039_affiliate_marketplace_links.sql in the Supabase SQL editor.' },
      { status: 400 },
    )
  }
  return NextResponse.json({ ok: true, links: data })
}

// POST: add a marketplace link. The tracking ID is copied from the
// URL's tag= parameter when it isn't typed in — never generated.
export async function POST(req: Request, { params }: Props) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError

  const { id } = await params
  const parsed = affiliateProductLinkSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please check the highlighted fields', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 400 })
  }

  let trackingId = parsed.data.tracking_id
  if (!trackingId) {
    try {
      trackingId = new URL(parsed.data.affiliate_url).searchParams.get('tag')
    } catch {
      trackingId = null
    }
  }
  if (!trackingId) {
    return NextResponse.json(
      { error: 'Add the tracking ID from Associates Central, or use a link that carries a tag= parameter', fieldErrors: { tracking_id: ['Add the tracking ID from Associates Central'] } },
      { status: 400 },
    )
  }

  const admin = createAdminClient()
  const { data, error } = await admin
    .from('affiliate_product_links')
    .insert({ ...parsed.data, tracking_id: trackingId, product_id: id })
    .select('*')
    .single()
  if (error) {
    const message =
      error.code === '23505'
        ? 'This product already has a link for that marketplace — delete it first to replace it'
        : error.message
    return NextResponse.json({ error: message }, { status: 400 })
  }

  revalidatePath('/', 'layout')
  return NextResponse.json({ ok: true, link: data })
}

// PATCH ?link=<id>: change a marketplace link's URL, tracking ID or
// default flag. DELETE ?link=<id>: remove it.
export async function PATCH(req: Request, { params }: Props) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError

  const { id } = await params
  const linkId = new URL(req.url).searchParams.get('link')
  if (!linkId) return NextResponse.json({ error: 'Missing link' }, { status: 400 })
  const parsed = affiliateProductLinkSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please check the highlighted fields', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 400 })
  }

  let trackingId = parsed.data.tracking_id
  if (!trackingId) {
    try {
      trackingId = new URL(parsed.data.affiliate_url).searchParams.get('tag')
    } catch {
      trackingId = null
    }
  }
  if (!trackingId) {
    return NextResponse.json(
      { error: 'Add the tracking ID from Associates Central, or use a link that carries a tag= parameter', fieldErrors: { tracking_id: ['Add the tracking ID from Associates Central'] } },
      { status: 400 },
    )
  }

  const admin = createAdminClient()
  const { data, error } = await admin
    .from('affiliate_product_links')
    .update({ ...parsed.data, tracking_id: trackingId })
    .eq('id', linkId)
    .eq('product_id', id)
    .select('*')
    .single()
  if (error || !data) return NextResponse.json({ error: error?.message ?? 'Not found' }, { status: 400 })

  revalidatePath('/', 'layout')
  return NextResponse.json({ ok: true, link: data })
}

export async function DELETE(req: Request, { params }: Props) {
  const { error: authError } = await requireAdmin()
  if (authError) return authError

  const { id } = await params
  const linkId = new URL(req.url).searchParams.get('link')
  if (!linkId) return NextResponse.json({ error: 'Missing link' }, { status: 400 })

  const admin = createAdminClient()
  const { error } = await admin.from('affiliate_product_links').delete().eq('id', linkId).eq('product_id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  revalidatePath('/', 'layout')
  return NextResponse.json({ ok: true })
}
