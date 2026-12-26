import type { SupabaseClient } from '@supabase/supabase-js'
import { campaignPackage } from './packages'
import { paidThrough, type PromotionCampaign } from './campaigns'

// promotion_payments: one row per verified movement of money. Written only by
// the signed Stripe webhook, the daily reconciliation and an admin recording a
// bank transfer. Revenue, MRR and "may this campaign run?" all come from here.

export interface PaymentRow {
  campaign_id: string | null
  external_id: string
  source: 'stripe' | 'manual'
  kind: 'payment' | 'refund' | 'dispute' | 'dispute_won'
  billing: 'recurring' | 'one_off'
  product: string
  amount_pence: number
  currency: string
  occurred_at: string
  livemode: boolean
  payment_intent_id?: string | null
  note?: string | null
}

/** True when the row is new; false when this movement was already recorded. Throws on any other failure. */
export async function recordPayment(db: SupabaseClient, row: PaymentRow): Promise<boolean> {
  const { error } = await db.from('promotion_payments').insert(row)
  if (!error) return true
  if (error.code === '23505') return false
  throw new Error(`payment not recorded: ${error.message}`)
}

export async function campaignPayments(db: SupabaseClient, campaignId: string): Promise<PaymentRow[]> {
  const { data, error } = await db.from('promotion_payments').select('*').eq('campaign_id', campaignId)
  if (error) throw new Error(`payments not readable: ${error.message}`)
  return (data ?? []) as PaymentRow[]
}

/** Money that counts: live Stripe payments and transfers an admin recorded. Test payments never do. */
export const isVerified = (p: Pick<PaymentRow, 'livemode' | 'source'>) => p.livemode || p.source === 'manual'

export function netPence(rows: PaymentRow[]): number {
  return rows.reduce((n, r) => n + (r.kind === 'payment' || r.kind === 'dispute_won' ? r.amount_pence : -r.amount_pence), 0)
}

/** Paid months, less any month since refunded in full or lost to a dispute. */
export function monthsPaid(rows: PaymentRow[]): number {
  const payments = rows.filter(r => r.kind === 'payment' && r.billing === 'recurring' && r.amount_pence > 0)
  return payments.filter(p => {
    if (!p.payment_intent_id) return true
    const related = rows.filter(r => r.payment_intent_id === p.payment_intent_id)
    return netPence(related) > 0
  }).length
}

/**
 * For a monthly campaign with a start date, sets its last day to exactly what
 * has been paid for. A renewal extends it, and a missed or refunded one doesn't,
 * so an unpaid promotion stops by itself.
 */
export async function syncPaidPeriod(db: SupabaseClient, campaignId: string): Promise<string | null> {
  const { data, error } = await db.from('promotion_campaigns').select('id, package, status, starts_on, ends_on, stripe_subscription_id').eq('id', campaignId).maybeSingle()
  if (error) throw new Error(error.message)
  const c = data as Pick<PromotionCampaign, 'package' | 'status' | 'starts_on' | 'ends_on' | 'stripe_subscription_id'> | null
  if (!c?.starts_on || !c.stripe_subscription_id || campaignPackage(c.package)?.billing !== 'monthly') return null
  if (!['agreed', 'active', 'paused', 'completed'].includes(c.status)) return null
  const months = monthsPaid(await campaignPayments(db, campaignId))
  if (!months) return null
  const ends_on = paidThrough(c.starts_on, months)
  if (ends_on === c.ends_on) return ends_on
  // A campaign that had run out comes back when a late renewal is collected
  const revive = c.status === 'completed' && c.ends_on !== null && ends_on > c.ends_on
  const { error: writeError } = await db.from('promotion_campaigns').update({ ends_on, ...(revive ? { status: 'active' } : {}) }).eq('id', campaignId)
  if (writeError) throw new Error(writeError.message)
  return ends_on
}
