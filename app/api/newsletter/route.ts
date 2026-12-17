import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { issueConfirmation } from '@/lib/newsletter/confirmation'
import { registerReferral } from '@/lib/referrals/service'
import { TOP10_REQUESTED, promisesTop10 } from '@/lib/newsletter/lead-magnet-source'
import { cleanUtm } from '@/lib/newsletter/utm'
import {
  CONSENT_TEXT,
  MAX_SIGNUPS_PER_IP_PER_HOUR,
  canResendConfirmation,
  clientIp,
  hashIp,
} from '@/lib/newsletter/optin'

// "No such column", from PostgREST's schema cache and from Postgres itself.
const UNKNOWN_COLUMN = new Set(['PGRST204', '42703'])

// Double opt-in: this endpoint only records a *pending* subscriber and emails a
// confirmation link. The subscriber becomes 'active' (and is synced to the
// provider / welcomed) in /api/newsletter/confirm.
//
// Referrals: an optional `ref` (a subscriber's referral code) is only ever acted on below, after a
// brand-new row has been inserted, so an address that is already in the database can never be
// "referred". It is recorded as pending and only counts once the new subscriber confirms
// (see /api/newsletter/confirm). A missing/invalid/unusable code is ignored silently.
//
// The response is identical whatever happens to the address (new, pending,
// already subscribed, unsubscribed, throttled), so the form can't be used to
// probe the list, and an existing unsubscribed/bounced/suppressed row is never
// reactivated by someone typing the address into a form.
export async function POST(req: Request) {
  const body = await req.json()
  const { email: rawEmail, first_name, source, consent, ref } = body
  const email = typeof rawEmail === 'string' ? rawEmail.toLowerCase().trim() : ''

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Invalid email' }, { status: 400 })
  }
  if (consent !== true) {
    return NextResponse.json({ error: 'Consent is required to subscribe' }, { status: 400 })
  }

  const supabase = createAdminClient()
  const ok = NextResponse.json({ ok: true, confirmation_required: true })

  const { data: existing } = await supabase
    .from('newsletter_subscribers')
    .select('id, status, confirm_sent_at, source, source_detail')
    .eq('email', email)
    .maybeSingle()

  if (existing) {
    // Still unconfirmed, and this time they used a form that promises the Top 10: note it, so the
    // list is sent once they confirm. `source` keeps saying where they first signed up.
    if (existing.status === 'pending' && promisesTop10(source) && !promisesTop10(existing.source) && existing.source_detail !== TOP10_REQUESTED) {
      await supabase.from('newsletter_subscribers').update({ source_detail: TOP10_REQUESTED }).eq('id', existing.id).eq('status', 'pending')
    }
    // A pending subscriber who didn't get / lost the email can ask again, with a cooldown.
    if (existing.status === 'pending' && canResendConfirmation(existing.confirm_sent_at)) {
      await issueConfirmation(supabase, email, first_name)
    }
    return ok
  }

  // Per-IP throttle so the form can't be used to mass-mail confirmation requests.
  const ipHash = hashIp(clientIp(req.headers))
  const { count: recent } = await supabase
    .from('newsletter_subscribers')
    .select('id', { count: 'exact', head: true })
    .eq('consent_ip_hash', ipHash)
    .gte('consent_at', new Date(Date.now() - 60 * 60 * 1000).toISOString())
  if ((recent ?? 0) >= MAX_SIGNUPS_PER_IP_PER_HOUR) return ok

  const row = {
    email,
    first_name: first_name || null,
    source: source ?? 'unknown',
    consent: true,
    status: 'pending',
    consent_method: 'double_opt_in',
    consent_at: new Date().toISOString(),
    consent_text: CONSENT_TEXT,
    consent_ip_hash: ipHash,
  }
  const insert = (values: object) => supabase.from('newsletter_subscribers').insert(values).select('id').single()
  const utm = cleanUtm(body)
  let { data: inserted, error: insertError } = await insert({ ...row, ...utm })
  // Campaign tags are a nice-to-have: if migration 049 hasn't been applied, sign them up without.
  if (insertError && UNKNOWN_COLUMN.has(insertError.code) && Object.keys(utm).length) {
    console.error('Newsletter UTM columns missing (apply migration 049):', insertError.message)
    ;({ data: inserted, error: insertError } = await insert(row))
  }
  if (insertError) {
    // 23505 = lost a race with a concurrent identical signup; nothing more to do.
    if (insertError.code !== '23505') {
      console.error('Newsletter insert error:', insertError.message)
      return NextResponse.json({ error: 'Subscription failed' }, { status: 500 })
    }
    return ok
  }

  if (ref && inserted?.id) {
    await registerReferral(supabase, { referredId: inserted.id, referredEmail: email, referredIpHash: ipHash, refCode: ref })
  }

  await issueConfirmation(supabase, email, first_name)
  return ok
}
