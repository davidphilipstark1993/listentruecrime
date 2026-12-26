import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { getStripe } from '@/lib/shop/stripe'
import { sanitizeEnv } from '@/lib/utils'
import {
  handlePromotionCheckoutExpired, handlePromotionCheckoutPaid, handlePromotionInvoiceFailed,
  handlePromotionInvoicePaid, handlePromotionSubscriptionDeleted,
} from '@/lib/promotion/payments'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

// Stripe → us, for self-serve promotion bookings only. Register it in Stripe as
// its own endpoint (…/api/promote/webhooks/stripe) with these events:
//   checkout.session.completed, checkout.session.async_payment_succeeded,
//   checkout.session.expired, customer.subscription.deleted,
//   invoice.payment_failed, invoice.paid
// Its signing secret goes in STRIPE_PROMOTE_WEBHOOK_SECRET. Stripe gives every
// endpoint its own secret, so the STRIPE_WEBHOOK_SECRET fallback only works
// where one secret signs everything (e.g. `stripe listen` in development).
// Shop sessions are ignored here. The shop webhook also handles promotion sessions, so a
// booking is recorded even where this endpoint has not been registered in Stripe.

function promoteWebhookSecret(): string {
  const raw = process.env.STRIPE_PROMOTE_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET || ''
  const secret = sanitizeEnv(raw)
  if (!secret) throw new Error('STRIPE_PROMOTE_WEBHOOK_SECRET (or STRIPE_WEBHOOK_SECRET) is not set')
  return secret
}

export async function POST(req: Request) {
  const signature = req.headers.get('stripe-signature')
  if (!signature) return NextResponse.json({ error: 'Missing signature' }, { status: 400 })

  const raw = await req.text()
  let event: Stripe.Event
  try {
    event = getStripe().webhooks.constructEvent(raw, signature, promoteWebhookSecret())
  } catch (err) {
    console.warn('Promotion webhook signature verification failed:', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        await handlePromotionCheckoutPaid(event.data.object as Stripe.Checkout.Session)
        break
      case 'checkout.session.expired':
        await handlePromotionCheckoutExpired(event.data.object as Stripe.Checkout.Session)
        break
      case 'customer.subscription.deleted':
        await handlePromotionSubscriptionDeleted(event.data.object as Stripe.Subscription)
        break
      case 'invoice.payment_failed':
        await handlePromotionInvoiceFailed(event.data.object as Stripe.Invoice)
        break
      case 'invoice.paid':
        await handlePromotionInvoicePaid(event.data.object as Stripe.Invoice)
        break
      default:
        break
    }
    return NextResponse.json({ received: true })
  } catch (err) {
    console.error(`Promotion webhook ${event.type} failed:`, err)
    // 500 makes Stripe redeliver; the handlers are idempotent.
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 })
  }
}
