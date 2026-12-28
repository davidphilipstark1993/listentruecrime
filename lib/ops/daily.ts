import type { SupabaseClient } from '@supabase/supabase-js'
import type Stripe from 'stripe'
import { sendEmail } from '@/lib/email/promotion-enquiry'
import { notifyAdmin } from '@/lib/email/adminNotify'
import { addDays, formatDay, ukToday, type PromotionCampaign } from '@/lib/promotion/campaigns'
import { advertiserLink, handlePromotionCheckoutExpired, handlePromotionCheckoutPaid, handlePromotionInvoicePaid, handlePromotionSubscriptionDeleted, handlePromotionSubscriptionUpdated } from '@/lib/promotion/payments'
import { modeAllowed } from '@/lib/promotion/webhook'
import { addMonths, getCampaignReport, monthRange } from '@/lib/promotion/report'
import { formatCtr } from '@/lib/ads/stats'
import { buildWeeklyReport, weeklyReportText } from './weekly-report'

// Runs once a day (.github/workflows/daily-operations.yml). Each step stands
// alone, can safely repeat, and one failing never stops the others.

type StepResult = Record<string, number | string>

/** Sends something at most once. If sending fails the claim is released, so the next run tries again. */
export async function sendOnce(db: SupabaseClient, key: string, send: () => Promise<boolean>): Promise<'sent' | 'already' | 'failed'> {
  const { error } = await db.from('report_deliveries').insert({ report_key: key })
  if (error?.code === '23505') return 'already'
  if (error) throw new Error(error.message)
  let ok = false
  try {
    ok = await send()
  } finally {
    if (!ok) await db.from('report_deliveries').delete().eq('report_key', key).is('sent_at', null)
  }
  if (!ok) return 'failed'
  await db.from('report_deliveries').update({ sent_at: new Date().toISOString() }).eq('report_key', key)
  return 'sent'
}

/**
 * Checks our records against Stripe, so a missed or unregistered webhook event
 * delays things by a day at most. Uses the webhook's own handlers.
 */
export async function reconcileStripe(db: SupabaseClient, stripe: Stripe): Promise<StepResult> {
  const { data, error } = await db.from('promotion_campaigns').select('id, status, payment_status, stripe_checkout_session_id, stripe_subscription_id, cancelled_on')
  if (error) throw new Error(error.message)
  let sessions = 0, subscriptions = 0, invoices = 0, failed = 0
  for (const c of data ?? []) {
    try {
      if (c.payment_status === 'pending' && c.stripe_checkout_session_id) {
        const s = await stripe.checkout.sessions.retrieve(c.stripe_checkout_session_id)
        if (!modeAllowed(s.livemode)) continue
        if (s.payment_status === 'paid') await handlePromotionCheckoutPaid(s)
        else if (s.status === 'expired') await handlePromotionCheckoutExpired(s)
        sessions++
      }
      if (c.stripe_subscription_id && !c.cancelled_on) {
        const sub = await stripe.subscriptions.retrieve(c.stripe_subscription_id)
        if (!modeAllowed(sub.livemode)) continue
        for (const invoice of (await stripe.invoices.list({ subscription: sub.id, status: 'paid', limit: 12 })).data) {
          if ((await handlePromotionInvoicePaid(invoice)) === 'recorded') invoices++
        }
        if (sub.status === 'canceled') await handlePromotionSubscriptionDeleted(sub)
        else await handlePromotionSubscriptionUpdated(sub)
        subscriptions++
      }
    } catch (err) {
      failed++
      console.error(`Stripe check failed for campaign ${c.id}:`, err instanceof Error ? err.message : err)
    }
  }
  return { sessions, subscriptions, invoicesRecovered: invoices, failed }
}

/** Marks campaigns complete a week after their last paid day, leaving time for a late renewal. They stopped showing on the day itself. */
export async function completeEnded(db: SupabaseClient, now: Date): Promise<StepResult> {
  const { data, error } = await db.from('promotion_campaigns').update({ status: 'completed' }).eq('status', 'active').lt('ends_on', addDays(ukToday(now), -7)).select('id')
  if (error) throw new Error(error.message)
  return { completed: data?.length ?? 0 }
}

/** From the 2nd of each month: last month's results, to each advertiser whose campaign ran in it. */
export async function monthlyAdvertiserReports(db: SupabaseClient, now: Date): Promise<StepResult> {
  const today = ukToday(now)
  if (Number(today.slice(8)) < 2) return { sent: 0 }
  const month = addMonths(today.slice(0, 7), -1)
  const { data, error } = await db.from('promotion_campaigns').select('*, enquiry:podcast_promotion_enquiries(name, email)')
    .in('status', ['active', 'paused', 'completed']).lte('starts_on', monthRange(month).to).gte('ends_on', `${month}-01`)
  if (error) throw new Error(error.message)
  const label = new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  let sent = 0, failed = 0
  for (const c of (data ?? []) as (PromotionCampaign & { enquiry: { name: string; email: string } | null })[]) {
    if (!c.enquiry?.email || !c.advertiser_token) continue
    try {
      const outcome = await sendOnce(db, `advertiser:${c.id}:${month}`, async () => {
        const r = await getCampaignReport(db, c.id, month)
        const text = [
          `Hi ${c.enquiry!.name.split(/\s+/)[0]},`, '',
          `Here is how your promotion for ${c.name} did in ${label}.`, '',
          `Seen on the website: ${r.impressions.toLocaleString('en-GB')}`,
          `Clicks from the website: ${r.clicks.toLocaleString('en-GB')} (${formatCtr(r)})`,
          ...r.newsletters.map(n => `Newsletter issue ${n.issue}: ${n.clicks === null ? 'clicks weren’t recorded by our email provider' : `${n.clicks} clicks`}`),
          '', 'These count your advert being seen and clicked. We can’t see listens or downloads.', '',
          'The full breakdown by placement is on your private page:', advertiserLink(c.advertiser_token!), '',
          c.ends_on ? `Your promotion is paid up to ${formatDay(c.ends_on)}.` : '', '', 'ListenTrueCrime',
        ].join('\n')
        return sendEmail({ to: [c.enquiry!.email], subject: `Your ${label} results: ${c.name}`, text })
      })
      if (outcome === 'sent') sent++
      if (outcome === 'failed') failed++
    } catch (err) {
      failed++
      console.error(`Advertiser report failed for ${c.id}:`, err instanceof Error ? err.message : err)
    }
  }
  return { sent, failed }
}

/** Every Monday. If Monday's run is missed, Tuesday or Wednesday sends the same week's report. */
export async function weeklyReport(db: SupabaseClient, now: Date): Promise<StepResult> {
  const today = ukToday(now)
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay()
  if (weekday < 1 || weekday > 3) return { weekly: 'not due' }
  const monday = addDays(today, 1 - weekday)
  const outcome = await sendOnce(db, `weekly:${monday}`, async () => {
    const report = await buildWeeklyReport(db, new Date(`${monday}T12:00:00Z`))
    return notifyAdmin(`LTC weekly report: ${formatDay(report.weekStart)} to ${formatDay(report.weekEnd)}`, weeklyReportText(report))
  })
  return { weekly: outcome }
}

export async function runDaily(db: SupabaseClient, stripe: Stripe | null, now = new Date()): Promise<{ ok: boolean; steps: Record<string, StepResult> }> {
  const steps: Record<string, StepResult> = {}
  let ok = true
  const step = async (name: string, fn: () => Promise<StepResult>) => {
    try {
      steps[name] = await fn()
      if (steps[name].failed || Object.values(steps[name]).includes('failed')) ok = false
    } catch (err) {
      ok = false
      steps[name] = { failed: 1 }
      console.error(`Daily step ${name} failed:`, err instanceof Error ? err.message : err)
    }
  }
  if (stripe) await step('stripe', () => reconcileStripe(db, stripe)) // first, so everything after sees true payments
  await step('campaigns', () => completeEnded(db, now))
  await step('advertisers', () => monthlyAdvertiserReports(db, now))
  await step('weekly', () => weeklyReport(db, now))
  return { ok, steps }
}
