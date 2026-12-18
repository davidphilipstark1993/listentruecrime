import { describe, expect, it } from 'vitest'
import { buildCheckoutSessionParams, checkoutMode, checkoutSchema, isPromotionSession, parsePodcastReference } from './checkout'
import { promotionPackages } from './packages'

const NOW = new Date('2026-12-18T12:00:00Z')
const valid = {
  package: 'featured',
  podcast_name: 'Faded Ink',
  podcast_ref: 'https://fadedink.example.com',
  contact_name: 'Sam Host',
  email: 'Sam@Example.com ',
  start_date: '2027-01-05',
}
const parse = (over: Record<string, unknown> = {}) => checkoutSchema(NOW).safeParse({ ...valid, ...over })
const errorsFor = (over: Record<string, unknown>) => {
  const r = parse(over)
  return r.success ? {} : r.error.flatten().fieldErrors
}

describe('checkout payload validation', () => {
  it('accepts a complete booking and normalises the email', () => {
    const r = parse()
    expect(r.success).toBe(true)
    if (r.success) expect(r.data.email).toBe('sam@example.com')
  })

  it.each(['featured', 'newsletter', 'package'])('accepts the %s package', pkg => {
    expect(parse({ package: pkg }).success).toBe(true)
  })

  it('rejects unknown packages and any client-sent price', () => {
    expect(errorsFor({ package: 'free_listing' })).toHaveProperty('package')
    expect(errorsFor({ package: 'platinum' })).toHaveProperty('package')
    const r = parse({ price: 1, agreed_price_pence: 1 })
    expect(r.success && 'agreed_price_pence' in r.data).toBe(false)
  })

  it('requires every field', () => {
    for (const f of ['podcast_name', 'podcast_ref', 'contact_name', 'email', 'start_date']) {
      expect(errorsFor({ [f]: '' })).toHaveProperty(f)
    }
  })

  it('rejects a bad email', () => {
    expect(errorsFor({ email: 'not-an-email' })).toHaveProperty('email')
  })

  it('accepts today (UK) but not the past, impossible dates or more than a year ahead', () => {
    expect(parse({ start_date: '2026-12-18' }).success).toBe(true)
    expect(errorsFor({ start_date: '2026-12-17' })).toHaveProperty('start_date')
    expect(errorsFor({ start_date: '2027-02-31' })).toHaveProperty('start_date')
    expect(errorsFor({ start_date: '05/01/2027' })).toHaveProperty('start_date')
    expect(errorsFor({ start_date: '2028-01-01' })).toHaveProperty('start_date')
  })

  it('rejects a podcast reference that is neither a website nor a slug', () => {
    expect(errorsFor({ podcast_ref: 'my podcast!!' })).toHaveProperty('podcast_ref')
    expect(errorsFor({ podcast_ref: 'javascript:alert(1)' })).toHaveProperty('podcast_ref')
  })

  it('rejects a filled honeypot', () => {
    expect(parse({ website_url: 'http://spam.example' }).success).toBe(false)
    expect(parse({ website_url: '' }).success).toBe(true)
  })

  it('caps field lengths', () => {
    expect(errorsFor({ podcast_name: 'x'.repeat(201) })).toHaveProperty('podcast_name')
    expect(errorsFor({ contact_name: 'x'.repeat(121) })).toHaveProperty('contact_name')
  })
})

describe('parsePodcastReference', () => {
  it('recognises an LTC slug or profile URL', () => {
    expect(parsePodcastReference('casefile-true-crime')).toEqual({ slug: 'casefile-true-crime', website: null })
    expect(parsePodcastReference('https://www.listentruecrime.com/podcasts/Serial/')).toEqual({ slug: 'serial', website: null })
    expect(parsePodcastReference('listentruecrime.com/blog/foo')).toEqual({ slug: null, website: null })
  })

  it('treats anything with a domain as a website', () => {
    expect(parsePodcastReference('fadedink.com')).toEqual({ slug: null, website: 'https://fadedink.com/' })
    expect(parsePodcastReference('http://show.example/feed')).toEqual({ slug: null, website: 'http://show.example/feed' })
  })
})

describe('buildCheckoutSessionParams', () => {
  const build = (pkg: string) => buildCheckoutSessionParams({
    base: 'https://www.listentruecrime.com',
    campaignId: 'camp_1',
    input: { package: pkg as 'featured', podcast_name: 'Faded Ink', email: 'sam@example.com', start_date: '2027-01-05' },
  })

  it('charges the package price in GBP, never anything else', () => {
    expect(promotionPackages.map(p => [p.id, p.pricePence, checkoutMode(p)])).toEqual([
      ['featured', 4900, 'subscription'], ['newsletter', 7500, 'payment'], ['package', 14900, 'payment'],
    ])
    for (const p of promotionPackages) {
      const item = build(p.id).line_items![0]
      expect(item.price_data).toMatchObject({ currency: 'gbp', unit_amount: p.pricePence })
      expect(item.quantity).toBe(1)
    }
  })

  it('uses a monthly subscription for Featured and one-off payments otherwise', () => {
    const featured = build('featured')
    expect(featured.mode).toBe('subscription')
    expect(featured.line_items![0].price_data!.recurring).toEqual({ interval: 'month' })
    expect(featured.subscription_data?.metadata).toMatchObject({ kind: 'promotion', campaign_id: 'camp_1' })
    expect(featured.payment_intent_data).toBeUndefined()

    for (const id of ['newsletter', 'package']) {
      const p = build(id)
      expect(p.mode).toBe('payment')
      expect(p.line_items![0].price_data!.recurring).toBeUndefined()
      expect(p.payment_intent_data?.metadata).toMatchObject({ kind: 'promotion', campaign_id: 'camp_1' })
      expect(p.subscription_data).toBeUndefined()
    }
  })

  it('carries the campaign id and the right return URLs', () => {
    const p = build('newsletter')
    expect(p.metadata).toMatchObject({ kind: 'promotion', campaign_id: 'camp_1', package: 'newsletter', requested_start: '2027-01-05' })
    expect(p.client_reference_id).toBe('camp_1')
    expect(p.success_url).toBe('https://www.listentruecrime.com/promote-your-podcast/success?session_id={CHECKOUT_SESSION_ID}')
    expect(p.cancel_url).toBe('https://www.listentruecrime.com/promote-your-podcast?cancelled=1')
    expect(p.customer_email).toBe('sam@example.com')
    expect(p.allow_promotion_codes).toBe(false)
  })

  it('turns Stripe Managed Payments off for every package', () => {
    for (const p of promotionPackages) {
      expect(build(p.id).managed_payments).toEqual({ enabled: false })
    }
  })
})

describe('isPromotionSession', () => {
  it('only matches sessions this flow created', () => {
    expect(isPromotionSession({ metadata: { kind: 'promotion', campaign_id: 'c' } })).toBe(true)
    expect(isPromotionSession({ metadata: { order_id: 'o' } })).toBe(false)
    expect(isPromotionSession({ metadata: { kind: 'promotion' } })).toBe(false)
    expect(isPromotionSession({ metadata: null })).toBe(false)
  })
})
