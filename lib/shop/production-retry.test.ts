import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeDb } from './test-utils/fake-supabase'

// The scheduled job's "send held orders to production" step. It used to retry
// every 15 minutes forever (163 printify.send_failed events on October orders),
// alerting each time. These pin down the skip conditions, the backoff and the cap.

const db = vi.hoisted(() => ({ current: null as any }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => db.current.client }))

const printify = vi.hoisted(() => ({
  printifyConfigured: vi.fn(() => true),
  createOrder: vi.fn(),
  sendToProduction: vi.fn(),
  getOrder: vi.fn(),
  PrintifyError: class PrintifyError extends Error {
    constructor(m: string, readonly status: number, readonly body: string, readonly retryable: boolean, readonly ambiguous = false) { super(m) }
  },
}))
vi.mock('./printify', () => printify)

const notify = vi.hoisted(() => ({ notifyAdmin: vi.fn(async () => {}) }))
vi.mock('@/lib/email/adminNotify', () => notify)
vi.mock('./email', async () => ({ ...(await vi.importActual<any>('./email')), sendShopEmail: vi.fn(async () => {}) }))
vi.mock('./stripe', () => ({ getStripe: () => ({}) }))

import { processDueRetries, productionSendDecision } from './orders'
import { MAX_PRODUCTION_SEND_ATTEMPTS } from './config'

const held = (over: Record<string, any> = {}): any => ({
  id: 'order_1', order_number: 'LTC-10001', created_at: '2026-10-20T10:00:00Z',
  payment_status: 'paid', refunded_pence: 0, fulfilment_status: 'created', fulfilment_attempts: 1,
  printify_order_id: 'pf_1', printify_sent_to_production_at: null, next_retry_at: null, last_error: null,
  currency: 'gbp', total_pence: 2900, ...over,
})

const failures = (orderId: string, n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `ev_${orderId}_${i}`, order_id: orderId, level: 'error', type: 'printify.send_failed', message: '8502' }))

const row = (id = 'order_1') => db.current.tables.shop_orders.find((o: any) => o.id === id)

beforeEach(() => {
  db.current = createFakeDb()
  db.current.tables.shop_events = []
  vi.clearAllMocks()
  process.env.SHOP_PRINTIFY_SEND_TO_PRODUCTION = 'true'
  process.env.STRIPE_SECRET_KEY = 'sk_live_x'
})

describe('productionSendDecision', () => {
  const now = new Date('2026-12-18T12:00:00Z')

  it('sends a paid, unrefunded, due order', () => {
    expect(productionSendDecision(held(), 0, now)).toBe('send')
    expect(productionSendDecision(held({ next_retry_at: '2026-12-18T11:59:00Z' }), 2, now)).toBe('send')
  })

  it.each(['pending', 'failed', 'expired', 'refunded', 'partially_refunded'])('never sends an order whose payment is %s', status => {
    expect(productionSendDecision(held({ payment_status: status }), 0, now)).toBe('not_paid')
  })

  it('never sends a paid order that has had any refund', () => {
    expect(productionSendDecision(held({ refunded_pence: 500 }), 0, now)).toBe('not_paid')
  })

  it('waits for the backoff to pass', () => {
    expect(productionSendDecision(held({ next_retry_at: '2026-12-18T12:30:00Z' }), 1, now)).toBe('wait')
  })

  it('stops after the attempt cap', () => {
    expect(productionSendDecision(held(), MAX_PRODUCTION_SEND_ATTEMPTS - 1, now)).toBe('send')
    expect(productionSendDecision(held(), MAX_PRODUCTION_SEND_ATTEMPTS, now)).toBe('exhausted')
    expect(productionSendDecision(held(), 163, now)).toBe('exhausted')
  })

  it('has nothing to send once sent, or without a Printify order', () => {
    expect(productionSendDecision(held({ printify_sent_to_production_at: '2026-12-01T00:00:00Z' }), 0, now)).toBe('nothing_to_send')
    expect(productionSendDecision(held({ printify_order_id: null }), 0, now)).toBe('nothing_to_send')
  })
})

describe('processDueRetries: held orders', () => {
  it('backs off after a failure and alerts only once', async () => {
    db.current.tables.shop_orders = [held()]
    printify.sendToProduction.mockRejectedValue(new Error('Printify 400'))

    await processDueRetries()
    expect(printify.sendToProduction).toHaveBeenCalledTimes(1)
    expect(row().next_retry_at).toBeTruthy()
    expect(notify.notifyAdmin).toHaveBeenCalledTimes(1)

    // The next 15-minute run is inside the backoff: no call, no alert.
    await processDueRetries()
    expect(printify.sendToProduction).toHaveBeenCalledTimes(1)
    expect(notify.notifyAdmin).toHaveBeenCalledTimes(1)

    // Once due again it retries, still without a second alert.
    row().next_retry_at = '2000-01-01T00:00:00.000Z'
    await processDueRetries()
    expect(printify.sendToProduction).toHaveBeenCalledTimes(2)
    expect(notify.notifyAdmin).toHaveBeenCalledTimes(1)
  })

  it('takes exhausted orders out of the loop with one alert', async () => {
    db.current.tables.shop_orders = [held()]
    db.current.tables.shop_events = failures('order_1', 163)

    await processDueRetries()
    expect(printify.sendToProduction).not.toHaveBeenCalled()
    expect(row()).toMatchObject({ fulfilment_status: 'needs_review', next_retry_at: null })
    expect(notify.notifyAdmin).toHaveBeenCalledTimes(1)

    await processDueRetries()
    expect(printify.sendToProduction).not.toHaveBeenCalled()
    expect(notify.notifyAdmin).toHaveBeenCalledTimes(1)
  })

  it('never sends refunded or unpaid orders, and stops picking them up', async () => {
    db.current.tables.shop_orders = [
      held({ id: 'refunded', order_number: 'LTC-1', printify_order_id: 'pf_r', payment_status: 'refunded', refunded_pence: 2900 }),
      held({ id: 'pending', order_number: 'LTC-2', printify_order_id: 'pf_p', payment_status: 'pending' }),
      held({ id: 'part', order_number: 'LTC-3', printify_order_id: 'pf_x', payment_status: 'partially_refunded', refunded_pence: 500 }),
    ]

    await processDueRetries()
    await processDueRetries()
    expect(printify.sendToProduction).not.toHaveBeenCalled()
    expect(row('refunded').fulfilment_status).toBe('cancelled')
    expect(row('pending').fulfilment_status).toBe('needs_review')
    expect(row('part').fulfilment_status).toBe('needs_review')
    expect(notify.notifyAdmin).not.toHaveBeenCalled()
    expect(db.current.tables.shop_events.filter((e: any) => e.type === 'printify.send_stopped')).toHaveLength(3)
  })

  it('still sends a healthy paid order', async () => {
    db.current.tables.shop_orders = [held()]
    printify.sendToProduction.mockResolvedValue({})
    const res = await processDueRetries()
    expect(res.retried).toBe(1)
    expect(row().fulfilment_status).toBe('in_production')
  })
})
