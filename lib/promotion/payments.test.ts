import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeDb } from '@/lib/shop/test-utils/fake-supabase'

const db = vi.hoisted(() => ({ current: null as any }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => db.current.client }))
const notify = vi.hoisted(() => ({ notifyAdmin: vi.fn(async () => true) }))
vi.mock('@/lib/email/adminNotify', () => notify)
const booking = vi.hoisted(() => ({
  sendPromotionBookingConfirmation: vi.fn(async () => true), sendPromotionPaymentFailed: vi.fn(async () => true), sendPromotionCancelled: vi.fn(async () => true),
}))
const stripe = vi.hoisted(() => ({ invoices: { retrieve: vi.fn() }, invoicePayments: { list: vi.fn(async () => ({ data: [] as any[] })) } }))
vi.mock('@/lib/shop/stripe', () => ({ getStripe: () => stripe }))
vi.mock('@/lib/email/promotion-booking', () => booking)

import {
  handlePromotionCheckoutExpired, handlePromotionCheckoutPaid, handlePromotionInvoiceFailed, handlePromotionSubscriptionDeleted, invoiceSubscriptionId,
} from './payments'
import { netPence } from './ledger'
import { processPromotionEvent } from './webhook'

const seed = (over: Record<string, any> = {}) => {
  db.current.tables.podcast_promotion_enquiries = [{ id: 'enq_1', name: 'Sam Host', email: 'sam@example.com', status: 'new' }]
  db.current.tables.promotion_campaigns = [{
    id: 'camp_1', name: 'Faded Ink', enquiry_id: 'enq_1', package: 'featured', status: 'pending_payment', payment_status: 'pending',
    agreed_price_pence: 4900, requested_start_on: '2027-01-05', renewal_consent: 'not_asked', stripe_checkout_session_id: 'cs_test_1', advertiser_token: 'tok', cancelled_on: null, ...over,
  }]
}
const campaign = () => db.current.tables.promotion_campaigns[0]
const session = (over: Record<string, any> = {}): any => ({
  id: 'cs_test_1', payment_status: 'paid', amount_total: 4900, currency: 'gbp', subscription: 'sub_1', payment_intent: null,
  customer_details: { email: 'sam@example.com' }, metadata: { kind: 'promotion', campaign_id: 'camp_1', package: 'featured' }, ...over,
})

beforeEach(() => {
  db.current = createFakeDb()
  vi.clearAllMocks()
})

describe('checkout.session.completed', () => {
  it('books and records payment, then emails the admin and buyer once even if Stripe redelivers', async () => {
    seed()
    expect(await handlePromotionCheckoutPaid(session())).toBe('booked')
    expect(campaign()).toMatchObject({
      status: 'booked', payment_status: 'paid', payment_reference: 'sub_1', stripe_subscription_id: 'sub_1', renewal_consent: 'given',
    })
    expect(db.current.tables.podcast_promotion_enquiries[0].status).toBe('won')

    expect(await handlePromotionCheckoutPaid(session())).toBe('duplicate')
    expect(notify.notifyAdmin).toHaveBeenCalledTimes(1)
    expect(booking.sendPromotionBookingConfirmation).toHaveBeenCalledTimes(1)
  })

  it('uses the payment intent as the reference for one-off packages', async () => {
    seed({ package: 'newsletter', agreed_price_pence: 7500 })
    await handlePromotionCheckoutPaid(session({ subscription: null, payment_intent: 'pi_1', amount_total: 7500 }))
    expect(campaign()).toMatchObject({ payment_reference: 'pi_1', renewal_consent: 'not_asked' })
  })

  it('ignores shop sessions and waits for delayed payments', async () => {
    seed()
    expect(await handlePromotionCheckoutPaid(session({ metadata: { order_id: 'order_1' } }))).toBe('ignored')
    expect(await handlePromotionCheckoutPaid(session({ payment_status: 'unpaid' }))).toBe('not_paid')
    expect(campaign().payment_status).toBe('pending')
    expect(notify.notifyAdmin).not.toHaveBeenCalled()
  })

  it('never books an amount that does not match what was agreed', async () => {
    seed()
    expect(await handlePromotionCheckoutPaid(session({ amount_total: 100 }))).toBe('mismatch')
    expect(campaign()).toMatchObject({ status: 'pending_payment', payment_status: 'pending' })
    expect((notify.notifyAdmin.mock.calls[0] as unknown as string[])[1]).toContain('NOT been booked')
    expect(booking.sendPromotionBookingConfirmation).not.toHaveBeenCalled()
  })
})

describe('other events', () => {
  it('cancels an unpaid booking when its checkout expires, but never a paid one', async () => {
    seed()
    await handlePromotionCheckoutExpired(session())
    expect(campaign()).toMatchObject({ status: 'cancelled', payment_status: 'none' })

    seed({ status: 'booked', payment_status: 'paid' })
    await handlePromotionCheckoutExpired(session())
    expect(campaign()).toMatchObject({ status: 'booked', payment_status: 'paid' })
  })

  it('marks a failed renewal and an ended subscription, alerting once each', async () => {
    seed({ status: 'active', payment_status: 'paid', stripe_subscription_id: 'sub_1' })
    const invoice: any = { id: 'in_1', amount_due: 4900, parent: { subscription_details: { subscription: 'sub_1' } } }
    await handlePromotionInvoiceFailed(invoice)
    await handlePromotionInvoiceFailed(invoice)
    expect(campaign().payment_status).toBe('failed')

    await handlePromotionSubscriptionDeleted({ id: 'sub_1', metadata: { kind: 'promotion', campaign_id: 'camp_1' } } as any)
    expect(campaign().payment_status).toBe('cancelled')
    expect(notify.notifyAdmin).toHaveBeenCalledTimes(2)
    expect(booking.sendPromotionPaymentFailed).toHaveBeenCalledTimes(1)
    expect(booking.sendPromotionCancelled).toHaveBeenCalledTimes(1)
  })

  it('reads the subscription from old and new invoice shapes', () => {
    expect(invoiceSubscriptionId({ subscription: 'sub_old' } as any)).toBe('sub_old')
    expect(invoiceSubscriptionId({ parent: { subscription_details: { subscription: { id: 'sub_new' } } } } as any)).toBe('sub_new')
    expect(invoiceSubscriptionId({} as any)).toBeNull()
  })
})

describe('the whole life of a payment', () => {
  const ledger = () => db.current.tables.promotion_payments ?? []
  let n = 0
  const event = (type: string, object: any, over = {}): any => ({ id: `evt_${++n}`, type, livemode: true, data: { object }, ...over })
  const invoice = (id: string, amount: number, pi: string, over = {}) => ({
    id, amount_paid: amount, amount_due: amount, currency: 'gbp', livemode: true, created: 1799000000, payment_intent: pi,
    parent: { subscription_details: { subscription: 'sub_1', metadata: { kind: 'promotion', campaign_id: 'camp_1' } } }, lines: { data: [{ period: { end: 1801000000 } }] }, ...over,
  })
  const running = { status: 'active', payment_status: 'paid', stripe_subscription_id: 'sub_1', starts_on: '2027-01-10', ends_on: '2027-02-09', agreed_price_pence: 2900 }

  it('records an invoice that arrives before the checkout event, then books without counting it twice', async () => {
    seed({ agreed_price_pence: 2900 })
    stripe.invoices.retrieve.mockResolvedValue(invoice('in_1', 2900, 'pi_1'))
    await processPromotionEvent(event('invoice.paid', invoice('in_1', 2900, 'pi_1')))
    expect(campaign().status).toBe('pending_payment')
    await processPromotionEvent(event('checkout.session.completed', session({ amount_total: 2900, invoice: 'in_1' })))
    expect(campaign()).toMatchObject({ status: 'booked', monthly_price_pence: 2900 })
    expect(ledger()).toHaveLength(1)
    expect((booking.sendPromotionBookingConfirmation.mock.calls[0] as any[])[0]).toMatchObject({ priceLabel: '£29 for the first month, then £49 / month' })
  })

  it('extends the campaign by one month per paid renewal, once per invoice', async () => {
    seed(running)
    await processPromotionEvent(event('invoice.paid', invoice('in_1', 2900, 'pi_1')))
    expect(campaign().ends_on).toBe('2027-02-09')
    const renewal = invoice('in_2', 4900, 'pi_2')
    await processPromotionEvent(event('invoice.paid', renewal))
    await processPromotionEvent(event('invoice.paid', renewal))
    expect(campaign()).toMatchObject({ ends_on: '2027-03-09', monthly_price_pence: 4900 })
    expect(ledger()).toHaveLength(2)
  })

  it('a failed renewal does not extend it; paying late brings it back', async () => {
    seed(running)
    await processPromotionEvent(event('invoice.paid', invoice('in_1', 2900, 'pi_1')))
    await processPromotionEvent(event('invoice.payment_failed', invoice('in_2', 0, 'pi_2', { amount_due: 4900 })))
    expect(campaign()).toMatchObject({ payment_status: 'failed', ends_on: '2027-02-09' })
    campaign().status = 'completed'
    await processPromotionEvent(event('invoice.paid', invoice('in_2', 4900, 'pi_2')))
    expect(campaign()).toMatchObject({ status: 'active', payment_status: 'paid', ends_on: '2027-03-09' })
  })

  it('cancelling keeps what was paid for', async () => {
    seed(running)
    const sub = { id: 'sub_1', metadata: { kind: 'promotion', campaign_id: 'camp_1' }, cancel_at_period_end: true }
    await processPromotionEvent(event('customer.subscription.updated', sub))
    expect(campaign()).toMatchObject({ cancel_at_period_end: true, status: 'active' })
    await processPromotionEvent(event('customer.subscription.deleted', sub))
    expect(campaign()).toMatchObject({ status: 'active', payment_status: 'cancelled', ends_on: '2027-02-09' })
  })

  it('refunds: partial keeps running, one month shortens it, full stops it', async () => {
    seed(running)
    await processPromotionEvent(event('invoice.paid', invoice('in_1', 2900, 'pi_1')))
    await processPromotionEvent(event('invoice.paid', invoice('in_2', 4900, 'pi_2')))
    const refund = (pi: string, total: number) => processPromotionEvent(event('charge.refunded', { id: `ch_${pi}`, payment_intent: pi, amount_refunded: total, currency: 'gbp', livemode: true }))
    await refund('pi_2', 1000)
    expect(campaign()).toMatchObject({ status: 'active', ends_on: '2027-03-09' })
    await refund('pi_2', 4900) // running total: 3900 more
    expect(campaign()).toMatchObject({ status: 'active', ends_on: '2027-02-09' })
    await refund('pi_1', 2900)
    expect(campaign()).toMatchObject({ status: 'cancelled', payment_status: 'refunded' })
    expect(netPence(ledger())).toBe(0)
  })

  it('a dispute pauses the campaign, and winning it restores the payment', async () => {
    seed(running)
    await processPromotionEvent(event('invoice.paid', invoice('in_1', 2900, 'pi_1')))
    const dispute = { id: 'dp_1', payment_intent: 'pi_1', amount: 2900, currency: 'gbp', livemode: true, created: 1799500000, reason: 'fraudulent', status: 'needs_response' }
    await processPromotionEvent(event('charge.dispute.created', dispute))
    expect(campaign()).toMatchObject({ status: 'paused', payment_status: 'disputed' })
    await processPromotionEvent(event('charge.dispute.closed', { ...dispute, status: 'won' }))
    expect(campaign()).toMatchObject({ payment_status: 'paid' })
    expect(netPence(ledger())).toBe(2900)
  })

  it('leaves shop refunds and shop checkouts to the shop, without logging them', async () => {
    seed()
    expect(await processPromotionEvent(event('charge.refunded', { id: 'ch_9', payment_intent: 'pi_shop', amount_refunded: 500 }))).toBe('ignored')
    expect(await processPromotionEvent(event('checkout.session.completed', session({ metadata: { order_id: 'o1' } })))).toBe('ignored')
    expect(db.current.tables.stripe_events ?? []).toEqual([])
  })

  it('works through one event once, but tries again after a failure', async () => {
    seed(running)
    const e = event('invoice.paid', invoice('in_1', 2900, 'pi_1'))
    const real = db.current.client.from
    db.current.client.from = (t: string) => { if (t === 'promotion_payments') throw new Error('database down'); return real(t) }
    await expect(processPromotionEvent(e)).rejects.toThrow('database down')
    db.current.client.from = real
    expect(await processPromotionEvent(e)).toBe('processed')
    expect(await processPromotionEvent(e)).toBe('duplicate')
    expect(ledger()).toHaveLength(1)
  })

  it('never lets a test payment book anything in production', async () => {
    vi.stubEnv('VERCEL_ENV', 'production')
    seed()
    await processPromotionEvent(event('checkout.session.completed', session(), { livemode: false }))
    expect(campaign().status).toBe('pending_payment')
    vi.unstubAllEnvs()
  })

  it('an unpaid offer keeps its pay link when a checkout expires', async () => {
    seed()
    await handlePromotionCheckoutExpired(session({ metadata: { kind: 'promotion', campaign_id: 'camp_1', from_offer: 'true' } }))
    expect(campaign()).toMatchObject({ status: 'offer_sent', payment_status: 'none' })
  })
})
