import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeDb } from '@/lib/shop/test-utils/fake-supabase'

const stripe = vi.hoisted(() => ({
  checkout: { sessions: { create: vi.fn(), retrieve: vi.fn(), expire: vi.fn() } },
  billingPortal: { configurations: { list: vi.fn(), create: vi.fn() }, sessions: { create: vi.fn() } },
}))
vi.mock('@/lib/shop/stripe', () => ({ getStripe: () => stripe }))
vi.mock('./intro', async original => ({ ...(await original<typeof import('./intro')>()), countIntroBookings: vi.fn(async () => 0), ensureIntroCoupon: vi.fn(async () => 'intro') }))
import { countIntroBookings } from './intro'
import { billingPortalUrl, campaignByToken, payable, startOfferPayment } from './portal'

const TOKEN = 'a'.repeat(48)
let db: any
const row = () => db.tables.promotion_campaigns[0]
const setup = (over = {}) => {
  db = createFakeDb()
  db.tables.promotion_campaigns = [{
    id: 'c1', name: 'Brand', package: 'site_sponsor', status: 'offer_sent', payment_status: 'none', agreed_price_pence: 30000, is_trial: false, advertiser_token: TOKEN,
    requested_start_on: null, cancelled_on: null, enquiry: { name: 'Sam', email: 'sam@example.com' }, ...over,
  }]
}
beforeEach(() => {
  vi.clearAllMocks()
  stripe.checkout.sessions.create.mockResolvedValue({ id: 'cs_1', url: 'https://checkout.stripe.com/x' })
})
const pay = async () => startOfferPayment(db.client, (await campaignByToken(db.client, TOKEN))!)

describe('advertiser page', () => {
  it('opens only with the exact token', async () => {
    setup()
    expect((await campaignByToken(db.client, TOKEN))?.id).toBe('c1')
    for (const bad of ['b'.repeat(48), 'a'.repeat(47), '', "a' or 1=1"]) expect(await campaignByToken(db.client, bad)).toBeNull()
  })
  it('charges exactly the agreed price, monthly, and only inside the published range', async () => {
    setup()
    expect(await pay()).toEqual({ ok: true, url: 'https://checkout.stripe.com/x' })
    const p = stripe.checkout.sessions.create.mock.calls[0][0]
    expect(p).toMatchObject({ mode: 'subscription', metadata: { campaign_id: 'c1', from_offer: 'true' } })
    expect(p.line_items[0].price_data).toMatchObject({ unit_amount: 30000, currency: 'gbp', recurring: { interval: 'month' } })
    expect(row()).toMatchObject({ status: 'pending_payment', stripe_checkout_session_id: 'cs_1' })
    expect(payable({ ...row(), status: 'offer_sent', payment_status: 'none', agreed_price_pence: 100 })).toBeNull()
    expect(payable({ ...row(), status: 'active', payment_status: 'paid' })).toBeNull()
    expect(payable({ ...row(), status: 'offer_sent', payment_status: 'none', is_trial: true })).toBeNull()
  })
  it('a second click returns the page that is already open', async () => {
    setup()
    await pay()
    stripe.checkout.sessions.retrieve.mockResolvedValue({ status: 'open', url: 'https://checkout.stripe.com/x' })
    expect(await pay()).toMatchObject({ ok: true })
    expect(stripe.checkout.sessions.create).toHaveBeenCalledTimes(1)
    stripe.checkout.sessions.retrieve.mockResolvedValue({ status: 'complete' })
    expect(await pay()).toMatchObject({ ok: false, status: 409 })
  })
  it('never sells the site sponsorship twice', async () => {
    setup()
    db.tables.promotion_campaigns.push({ id: 'c2', package: 'site_sponsor', status: 'active', cancelled_on: null })
    expect(await pay()).toMatchObject({ ok: false, error: expect.stringContaining('Another sponsor') })
    expect(stripe.checkout.sessions.create).not.toHaveBeenCalled()
  })
  it('refuses the intro price once its places have gone', async () => {
    setup({ package: 'featured', agreed_price_pence: 2900 })
    vi.mocked(countIntroBookings).mockResolvedValueOnce(3)
    expect(await pay()).toMatchObject({ ok: false, error: expect.stringContaining('introductory') })
    expect(await pay()).toMatchObject({ ok: true })
    expect(stripe.checkout.sessions.create.mock.calls[0][0]).toMatchObject({ discounts: [{ coupon: 'intro' }] })
  })
  it('reopens the offer when Stripe fails', async () => {
    setup()
    stripe.checkout.sessions.create.mockRejectedValue(new Error('down'))
    await expect(pay()).rejects.toThrow('down')
    expect(row()).toMatchObject({ status: 'offer_sent', payment_status: 'none' })
  })
  it('billing cancels at the end of the paid month, and its settings are created once', async () => {
    setup({ stripe_customer_id: 'cus_1', stripe_subscription_id: 'sub_1' })
    stripe.billingPortal.configurations.list.mockResolvedValueOnce({ data: [] }).mockResolvedValue({ data: [{ id: 'bpc_1', metadata: { tag: 'ltc_promotion_v1' } }] })
    stripe.billingPortal.configurations.create.mockResolvedValue({ id: 'bpc_1' })
    stripe.billingPortal.sessions.create.mockResolvedValue({ url: 'https://billing.stripe.com/x' })
    await billingPortalUrl(row()); await billingPortalUrl(row())
    expect(stripe.billingPortal.configurations.create).toHaveBeenCalledTimes(1)
    expect(stripe.billingPortal.configurations.create.mock.calls[0][0].features.subscription_cancel).toEqual({ enabled: true, mode: 'at_period_end' })
    expect(await billingPortalUrl({ ...row(), stripe_customer_id: null })).toBeNull()
  })
})
