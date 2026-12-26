import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeDb } from '@/lib/shop/test-utils/fake-supabase'

const mail = vi.hoisted(() => ({ sendPromotionLive: vi.fn(async () => true), sendPromotionBookingConfirmation: vi.fn(), sendPromotionPaymentFailed: vi.fn(), sendPromotionCancelled: vi.fn() }))
vi.mock('@/lib/email/promotion-booking', () => mail)
vi.mock('@/lib/ads/upload', () => ({ validateAdImage: () => ({ ok: true, ext: 'jpg', contentType: 'image/jpeg', width: 1400, height: 1400 }) }))
vi.mock('./inventory', async original => ({ ...(await original<typeof import('./inventory')>()), loadPlacedAds: vi.fn(async () => []) }))

import { launchCampaign } from './launch'

let db: any
const now = new Date('2027-01-11T10:00:00Z') // a Monday
const pay = { campaign_id: 'c1', kind: 'payment', source: 'stripe', livemode: true, billing: 'recurring', amount_pence: 2900, payment_intent_id: 'pi_1' }
const row = () => db.tables.promotion_campaigns[0]
const setup = (over: object = {}, payments: object[] = [pay]) => {
  db = createFakeDb()
  db.client.storage = { from: () => ({ upload: async () => ({ error: null }) }) }
  db.tables.promotion_payments = payments
  db.tables.promotion_campaigns = [{
    id: 'c1', name: 'Show', package: 'featured', status: 'booked', payment_status: 'paid', podcast_id: 'p1', advertiser_token: 'tok', stripe_subscription_id: 'sub_1',
    podcast: { title: 'Show', is_published: true, image_url: 'https://img.example/a.jpg', platforms: ['Spotify'], platform_urls: { Spotify: 'https://open.spotify.com/show/1' }, short_description: 'About it' },
    enquiry: { name: 'Sam', email: 'sam@example.com' }, ...over,
  }]
}
beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('fetch', vi.fn(async () => new Response(new Uint8Array([1]))))
})

describe('launchCampaign', () => {
  it('starts a paid month today, builds the advert from the listing and tells the advertiser', async () => {
    setup()
    expect(await launchCampaign(db.client, 'c1', { now })).toEqual({ ok: true, startsOn: '2027-01-11', endsOn: '2027-02-10', issueOn: null })
    expect(row()).toMatchObject({ status: 'active' })
    expect(db.tables.ads[0]).toMatchObject({ destination_url: 'https://open.spotify.com/show/1', campaign_id: 'c1', is_active: true })
    expect(db.tables.ads[0].placements).toContain('promoted_home')
    expect(mail.sendPromotionLive).toHaveBeenCalledTimes(1)
    expect((await launchCampaign(db.client, 'c1', { now })).ok).toBe(false) // already running
  })
  it('refuses without a verified payment', async () => {
    for (const payments of [[], [{ ...pay, livemode: false }]]) {
      setup({}, payments)
      expect(await launchCampaign(db.client, 'c1', { now })).toMatchObject({ ok: false, error: expect.stringContaining('No verified payment') })
      expect(row().status).toBe('booked')
    }
  })
  it('gives a package the next free Sunday issue and makes sure it runs until then', async () => {
    setup({ package: 'newsletter', stripe_subscription_id: null }, [{ ...pay, billing: 'one_off', amount_pence: 7500 }])
    db.tables.promotion_campaigns.push({ id: 'c2', status: 'active', newsletter_issue_on: '2027-01-17' })
    expect(await launchCampaign(db.client, 'c1', { now })).toMatchObject({ ok: true, issueOn: '2027-01-24', endsOn: '2027-01-24' })
  })
  it('needs a published listing with somewhere to send people', async () => {
    setup({ podcast: { title: 'Show', is_published: false } })
    expect(await launchCampaign(db.client, 'c1', { now })).toMatchObject({ ok: false, error: expect.stringContaining('Publish') })
    setup({ podcast: { title: 'Show', is_published: true, platforms: [], platform_urls: {}, image_url: 'https://x.example/a.jpg' } })
    expect(await launchCampaign(db.client, 'c1', { now })).toMatchObject({ ok: false, error: expect.stringContaining('no listening link') })
  })
})
