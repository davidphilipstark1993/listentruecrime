import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeDb } from '@/lib/shop/test-utils/fake-supabase'

const db = vi.hoisted(() => ({ current: null as any }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => db.current.client }))
const notify = vi.hoisted(() => ({ notifyAdmin: vi.fn(async () => true) }))
vi.mock('@/lib/email/adminNotify', () => notify)
const booking = vi.hoisted(() => ({ sendPromotionBookingConfirmation: vi.fn(async () => true) }))
vi.mock('@/lib/email/promotion-booking', () => booking)

import {
  handlePromotionCheckoutExpired, handlePromotionCheckoutPaid, handlePromotionInvoiceFailed, handlePromotionSubscriptionDeleted, invoiceSubscriptionId,
} from './payments'

const seed = (over: Record<string, any> = {}) => {
  db.current.tables.podcast_promotion_enquiries = [{ id: 'enq_1', name: 'Sam Host', email: 'sam@example.com', status: 'new' }]
  db.current.tables.promotion_campaigns = [{
    id: 'camp_1', name: 'Faded Ink', enquiry_id: 'enq_1', package: 'featured', status: 'pending_payment', payment_status: 'pending',
    agreed_price_pence: 4900, requested_start_on: '2027-01-05', renewal_consent: 'not_asked', ...over,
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

  it('flags an amount that does not match the package', async () => {
    seed()
    await handlePromotionCheckoutPaid(session({ amount_total: 100 }))
    expect((notify.notifyAdmin.mock.calls[0] as unknown as string[])[1]).toContain('WARNING')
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
  })

  it('reads the subscription from old and new invoice shapes', () => {
    expect(invoiceSubscriptionId({ subscription: 'sub_old' } as any)).toBe('sub_old')
    expect(invoiceSubscriptionId({ parent: { subscription_details: { subscription: { id: 'sub_new' } } } } as any)).toBe('sub_new')
    expect(invoiceSubscriptionId({} as any)).toBeNull()
  })
})
