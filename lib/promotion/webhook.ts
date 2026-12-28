import type Stripe from 'stripe'
import { createAdminClient } from '@/lib/supabase/admin'
import { isPromotionSession } from './checkout'
import {
  handlePromotionCheckoutExpired, handlePromotionCheckoutPaid, handlePromotionDispute, handlePromotionInvoiceFailed, handlePromotionInvoicePaid,
  handlePromotionRefund, handlePromotionSubscriptionDeleted, handlePromotionSubscriptionUpdated,
} from './payments'

// One processor for promotion events, called by both Stripe webhooks after they
// have verified the signature. Stripe may deliver the same event to both, or
// twice to one; stripe_events makes sure it is only worked through once.

/** Register these on the promotion endpoint in Stripe (…/api/promote/webhooks/stripe). */
export const PROMOTION_EVENTS = [
  'checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.expired',
  'invoice.paid', 'invoice.payment_failed',
  'customer.subscription.updated', 'customer.subscription.deleted',
  'charge.refunded', 'charge.dispute.created', 'charge.dispute.closed',
] as const satisfies readonly Stripe.Event.Type[]

/** Events that can only be a promotion's. The shop sells no subscriptions. */
function isPromotionEvent(event: Stripe.Event): boolean {
  if (event.type.startsWith('checkout.session.')) return isPromotionSession(event.data.object as Stripe.Checkout.Session)
  return event.type.startsWith('invoice.') || event.type.startsWith('customer.subscription.')
}

const mayBeEither = (type: string) => type === 'charge.refunded' || type.startsWith('charge.dispute.')

/** Live events only in production, so a test payment can never book or activate anything there. */
export function modeAllowed(livemode: boolean, env: string | undefined = process.env.VERCEL_ENV): boolean {
  return env === 'production' ? livemode : true
}

/**
 * 'ignored' means the event isn't about a promotion, so the shop should look at it.
 * Throws when processing fails, so the caller answers 500 and Stripe retries.
 */
export async function processPromotionEvent(event: Stripe.Event): Promise<'ignored' | 'duplicate' | 'processed'> {
  const ours = isPromotionEvent(event)
  if (!ours && !mayBeEither(event.type)) return 'ignored'
  if (!modeAllowed(event.livemode)) {
    console.warn(`Ignored a test-mode ${event.type} in production`)
    return ours ? 'processed' : 'ignored'
  }

  const db = createAdminClient()
  const { data: seen, error: seenError } = await db.from('stripe_events').select('processed_at').eq('event_id', event.id).maybeSingle()
  if (seenError) throw new Error(`event log not readable: ${seenError.message}`)
  if (seen?.processed_at) return 'duplicate'
  if (!seen && ours) {
    const { error } = await db.from('stripe_events').insert({ event_id: event.id, type: event.type, livemode: event.livemode })
    if (error && error.code !== '23505') throw new Error(`event not logged: ${error.message}`)
  }

  try {
    if ((await dispatch(event)) === 'ignored' && !ours) return 'ignored'
  } catch (err) {
    await db.from('stripe_events').upsert(
      { event_id: event.id, type: event.type, livemode: event.livemode, error: (err instanceof Error ? err.message : String(err)).slice(0, 500) }, { onConflict: 'event_id' })
    throw err
  }
  const { error } = await db.from('stripe_events').upsert(
    { event_id: event.id, type: event.type, livemode: event.livemode, processed_at: new Date().toISOString(), error: null }, { onConflict: 'event_id' })
  if (error) console.error('Event handled but not marked as processed:', error.message) // safe: every handler can repeat
  return 'processed'
}

async function dispatch(event: Stripe.Event): Promise<unknown> {
  const object = event.data.object
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded':
      return handlePromotionCheckoutPaid(object as Stripe.Checkout.Session)
    case 'checkout.session.expired':
      return handlePromotionCheckoutExpired(object as Stripe.Checkout.Session)
    case 'invoice.paid':
      return handlePromotionInvoicePaid(object as Stripe.Invoice)
    case 'invoice.payment_failed':
      return handlePromotionInvoiceFailed(object as Stripe.Invoice)
    case 'customer.subscription.updated':
      return handlePromotionSubscriptionUpdated(object as Stripe.Subscription)
    case 'customer.subscription.deleted':
      return handlePromotionSubscriptionDeleted(object as Stripe.Subscription)
    case 'charge.refunded':
      return handlePromotionRefund(object as Stripe.Charge)
    case 'charge.dispute.created':
    case 'charge.dispute.closed':
      return handlePromotionDispute(object as Stripe.Dispute)
    default:
      return 'ignored'
  }
}
