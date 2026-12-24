import { describe, expect, it } from 'vitest'
import { buildCheckoutSessionParams } from './checkout'
import { featuredIntro, INTRO_COUPON_ID, introCouponParams, introSlotsLeft } from './intro'
import { PROMOTION_INTEREST_VALUES, siteSponsorFallback, siteSponsorTier } from './packages'

const input = { package: 'featured' as const, podcast_name: 'Faded Ink', email: 'sam@example.com', start_date: '2027-01-05' }

describe('Featured intro first month', () => {
  const pkg = featuredIntro()!

  it('is £29 for the first three shows, then £49 a month', () => {
    expect(pkg.intro).toMatchObject({ pricePence: 2900, slots: 3 })
    expect(pkg.pricePence).toBe(4900)
    expect(introSlotsLeft(pkg, 0)).toBe(3)
    expect(introSlotsLeft(pkg, 2)).toBe(1)
    expect(introSlotsLeft(pkg, 5)).toBe(0)
  })

  it('discounts only the first invoice, by the difference', () => {
    expect(introCouponParams(pkg)).toMatchObject({ id: INTRO_COUPON_ID, amount_off: 2000, currency: 'gbp', duration: 'once' })
  })

  it('attaches the coupon to the Checkout Session instead of promotion codes', () => {
    const p = buildCheckoutSessionParams({ base: 'https://x.test', campaignId: 'c1', input, introCouponId: INTRO_COUPON_ID })
    expect(p.discounts).toEqual([{ coupon: INTRO_COUPON_ID }])
    expect(p.allow_promotion_codes).toBeUndefined()
    expect(p.metadata).toMatchObject({ intro_first_month: 'true' })
    expect(p.line_items?.[0].price_data?.unit_amount).toBe(4900) // renews at the full price
  })

  it('leaves a full-price booking unchanged', () => {
    const p = buildCheckoutSessionParams({ base: 'https://x.test', campaignId: 'c1', input })
    expect(p.discounts).toBeUndefined()
    expect(p.allow_promotion_codes).toBe(false)
    expect(p.metadata).not.toHaveProperty('intro_first_month')
  })

  it('never discounts a one-off package', () => {
    const p = buildCheckoutSessionParams({ base: 'https://x.test', campaignId: 'c1', input: { ...input, package: 'newsletter' }, introCouponId: INTRO_COUPON_ID })
    expect(p.discounts).toBeUndefined()
  })
})

describe('Site-Wide Sponsor enquiries', () => {
  it('can be chosen on the enquiry form', () => {
    expect(PROMOTION_INTEREST_VALUES).toContain('site_sponsor')
  })

  it('fall back to not_sure, tagged, where the database predates migration 052', () => {
    expect(siteSponsorFallback({ package_interest: 'site_sponsor', message: 'Hello' }))
      .toEqual({ package_interest: 'not_sure', message: `[${siteSponsorTier.name}] Hello` })
    expect(siteSponsorFallback({ package_interest: 'site_sponsor', message: null }).message).toBe(`[${siteSponsorTier.name}]`)
  })
})
