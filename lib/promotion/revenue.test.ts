import { describe, expect, it } from 'vitest'
import type { PaymentRow } from './ledger'
import { summariseRevenue, type RevenueCampaign } from './revenue'

const now = new Date('2027-02-15T12:00:00Z')
const camp = (id: string, over: Partial<RevenueCampaign> = {}): RevenueCampaign => ({
  id, name: id, package: 'featured', status: 'active', payment_status: 'paid', agreed_price_pence: 4900, starts_on: '2027-01-05', ends_on: '2027-03-04',
  stripe_subscription_id: `sub_${id}`, monthly_price_pence: 4900, cancel_at_period_end: false, subscription_started_on: '2027-01-05', cancelled_on: null, ...over,
})
const pay = (campaign_id: string, amount_pence: number, day: string, over: Partial<PaymentRow> = {}): PaymentRow => ({
  campaign_id, external_id: `${campaign_id}-${day}-${over.kind ?? 'p'}`, source: 'stripe', kind: 'payment', billing: 'recurring', product: 'featured', amount_pence,
  currency: 'gbp', occurred_at: `${day}T10:00:00Z`, livemode: true, ...over,
})

describe('revenue', () => {
  it('counts only live, paid, continuing subscriptions as MRR', () => {
    const campaigns = [
      camp('a'),
      camp('intro', { monthly_price_pence: 2900, subscription_started_on: '2027-02-10' }),
      camp('sponsor', { package: 'site_sponsor', monthly_price_pence: 30000 }),
      camp('failed', { payment_status: 'failed' }),
      camp('gone', { payment_status: 'cancelled', cancelled_on: '2027-02-12' }),
      camp('test-only'),
      camp('oneoff', { package: 'newsletter', stripe_subscription_id: null, subscription_started_on: null, monthly_price_pence: null }),
      camp('proposal', { status: 'offer_sent', payment_status: 'none', stripe_subscription_id: null, subscription_started_on: null, monthly_price_pence: null }),
    ]
    const payments = [
      pay('a', 4900, '2027-02-05'), pay('intro', 2900, '2027-02-10'), pay('sponsor', 30000, '2027-02-01', { product: 'site_sponsor' }), pay('failed', 4900, '2027-01-05'), pay('gone', 4900, '2027-01-05'),
      pay('test-only', 4900, '2027-02-05', { livemode: false }), pay('oneoff', 7500, '2027-02-11', { billing: 'one_off', product: 'newsletter' }),
      pay('a', 1000, '2027-02-13', { kind: 'refund' }),
    ]
    const r = summariseRevenue(campaigns, payments, now)
    expect(r.mrrPence).toBe(4900 + 2900 + 30000)
    expect(r.arrPence).toBe(r.mrrPence * 12)
    expect(r.nextMrrPence).toBe(4900 + 4900 + 30000)
    expect(r.activeSubscriptions).toBe(3)
    expect(r.collected.month).toBe(4900 + 2900 + 30000 + 7500 - 1000)
    expect(r.oneOffMonthPence).toBe(7500)
    expect(r.refundsMonthPence).toBe(1000)
    expect(r.newSubscriptionsMonth).toBe(1)
    expect(r.cancellationsMonth).toBe(1)
    expect(r.churnPercent).toBe(25) // one of the four active on 1 February: a, sponsor, failed, gone
    expect(r.newCustomers7.sort()).toEqual(['intro', 'oneoff'])
    expect(r.lostCustomers7).toEqual(['gone'])
    expect(r.outstanding.map(o => o.name)).toEqual(['failed'])
    expect(r.nextMilestone).toMatchObject({ by: '2027-02-28', pence: 83_900, shortfallPence: 83_900 - 37_800 })
    expect(r.byProduct.find(p => p.product === 'newsletter')).toMatchObject({ mrrPence: 0, monthPence: 7500 })
  })
  it('is zero, not invented, with nothing sold', () => {
    const r = summariseRevenue([], [], now)
    expect(r).toMatchObject({ mrrPence: 0, targetPercent: 0, churnPercent: null, payingCustomers: 0 })
  })
  it('a booked cancellation counts until it takes effect, but not in next month’s figure', () => {
    const r = summariseRevenue([camp('a', { cancel_at_period_end: true })], [pay('a', 4900, '2027-02-05')], now)
    expect([r.mrrPence, r.nextMrrPence]).toEqual([4900, 0])
  })
})
