import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeDb } from '@/lib/shop/test-utils/fake-supabase'

// Who is calling: null = signed out, false = signed in but not an admin
const auth = vi.hoisted(() => ({ admin: null as boolean | null }))
const db = vi.hoisted(() => ({ current: null as any, touched: 0 }))
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: auth.admin === null ? null : { id: 'u1' } } }) },
    from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { is_admin: auth.admin } }) }) }) }),
  }),
}))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => { db.touched++; return db.current.client } }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
const send = vi.hoisted(() => vi.fn(async () => ({ campaignId: 'sg1', sentCount: 1 })))
vi.mock('@/lib/email/newsletter-campaign', () => ({ sendNewsletterCampaign: send }))

import { revalidatePath } from 'next/cache'
import { POST as createCampaign } from './route'
import { PATCH as saveCampaign } from './[id]/route'
import { GET as exportReport } from './[id]/report/route'
import { POST as createAd } from '../ads/route'
import { DELETE as deleteAd, PATCH as patchAd } from '../ads/[id]/route'
import { POST as track } from '../../ads/track/route'
import { PATCH as patchIssue } from '../../newsletters/[id]/route'
import { POST as approveIssue } from '../../newsletters/[id]/approve-for-sending/route'
import { SHARED_SLOT_CAPACITY } from '@/lib/ads/placements'
import { sendApprovedManualNewsletter } from '@/lib/newsletter/manualSend'

const id = (n: number) => `${String(n).repeat(8)}-1111-4111-8111-111111111111`
const ENQUIRY = id(1), PODCAST = id(2), ONE = id(3), TWO = id(4), AD = id(5), ISSUE = id(6), SPONSOR = id(7), UNPUBLISHED = id(8)

const req = (body?: unknown, headers: Record<string, string> = {}) =>
  new Request('http://localhost/x?month=2027-01', body === undefined ? { headers } : { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', ...headers } })
const p = (value: string) => ({ params: Promise.resolve({ id: value }) })

const form = {
  name: 'Show', podcast: 'show', package: 'featured', status: 'active', starts_on: '2027-01-10', ends_on: '2027-01-31', accepted_on: '2027-01-02',
  is_trial: false, agreed_price_pence: 4900, renewal_consent: 'not_asked', renewal_consent_on: null, payment_status: 'none', payment_reference: null, admin_notes: null,
}
const adBody = {
  title: 'Show', description: null, destination_url: 'https://show.example/', button_text: 'Listen now', image_path: `${id(9)}.jpg`, image_alt: null,
  image_width: 1400, image_height: 1400, placements: ['promoted_home'], is_active: true, campaign_id: TWO,
}
const t = () => db.current.tables

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2027-01-15T12:00:00Z'), toFake: ['Date'] })
  vi.clearAllMocks()
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
  auth.admin = true
  db.current = createFakeDb()
  db.touched = 0
  const campaign = (cid: string, over = {}) => ({ id: cid, name: cid === ONE ? 'One' : 'Two', enquiry_id: ENQUIRY, podcast_id: PODCAST, package: 'featured', status: 'active', starts_on: '2027-01-10', ends_on: '2027-01-31', ...over })
  t().podcast_promotion_enquiries = [{ id: ENQUIRY, status: 'quoted' }]
  t().podcasts = [{ id: PODCAST, slug: 'show', title: 'Show', is_published: true }, { id: UNPUBLISHED, slug: 'hidden', title: 'Hidden', is_published: false }]
  t().promotion_campaigns = [campaign(ONE), campaign(TWO, { status: 'offer_sent', starts_on: null, ends_on: null })]
  const row = (aid: string, placements: string[]) => ({
    ...adBody, id: aid, placements, campaign_id: ONE, campaign: t().promotion_campaigns[0], archived_at: null, starts_at: null, ends_at: null, utm_campaign: null,
  })
  t().ads = [row(AD, ['promoted_home']), row(SPONSOR, ['newsletter_sponsor'])]
  t().newsletters = [{ id: ISSUE, title: 'Issue', issue_number: 30, status: 'approved', publication_date: '2027-01-17', sponsor_ad_id: SPONSOR }]
  t().newsletter_submissions = [1, 2, 3, 4, 5].map(n => ({ id: `s${n}`, newsletter_id: ISSUE, status: 'approved', podcast_name: `Pod ${n}`, created_at: n }))
  t().newsletter_subscribers = [{ email: 'a@example.com', status: 'active' }]
})

describe('permissions', () => {
  const calls: [string, () => Promise<Response>][] = [
    ['create campaign', () => createCampaign(req({ ...form, enquiry_id: ENQUIRY }))],
    ['save campaign', () => saveCampaign(req(form), p(ONE))],
    ['export report', () => exportReport(req(), p(ONE))],
    ['create advert', () => createAd(req(adBody))],
    ['change advert', () => patchAd(req({ is_active: false }), p(AD))],
    ['delete advert', () => deleteAd(req(), p(AD))],
    ['change newsletter sponsor', () => patchIssue(req({ sponsor_ad_id: null }), p(ISSUE))],
    ['approve newsletter', () => approveIssue(req(), p(ISSUE))],
  ]
  it.each(calls)('%s: 401 signed out, 403 for a non-admin, and the database is never touched', async (_name, call) => {
    auth.admin = null
    expect((await call()).status).toBe(401)
    auth.admin = false
    expect((await call()).status).toBe(403)
    expect(db.touched).toBe(0)
  })
})

describe('campaign records', () => {
  it('creates one from an enquiry without emailing anyone or touching the podcast or enquiry', async () => {
    const before = JSON.stringify([t().podcasts, t().podcast_promotion_enquiries])
    const res = await createCampaign(req({ ...form, status: 'offer_sent', enquiry_id: ENQUIRY }))
    expect(res.status).toBe(200)
    expect(t().promotion_campaigns.at(-1)).toMatchObject({ enquiry_id: ENQUIRY, podcast_id: PODCAST, status: 'offer_sent', payment_status: 'none' })
    expect(JSON.stringify([t().podcasts, t().podcast_promotion_enquiries])).toBe(before)
    expect(send).not.toHaveBeenCalled()
  })
  it('needs a real enquiry', async () => {
    expect((await createCampaign(req(form))).status).toBe(400)
    expect((await createCampaign(req({ ...form, enquiry_id: id(9) }))).status).toBe(400)
  })
  it('will not run for a missing or unpublished listing', async () => {
    for (const podcast of ['nope', 'hidden']) {
      const res = await saveCampaign(req({ ...form, podcast }), p(ONE))
      expect(res.status).toBe(400)
      expect((await res.json()).fieldErrors.podcast).toBeTruthy()
    }
  })
  it('refreshes cached pages when a campaign is paused', async () => {
    expect((await saveCampaign(req({ ...form, status: 'paused' }), p(ONE))).status).toBe(200)
    expect(revalidatePath).toHaveBeenCalledWith('/', 'layout')
  })
})

describe('inventory', () => {
  // Fill every other place in the shared homepage slot over campaign ONE's dates
  const fillHomepage = () => {
    for (let i = 1; i < SHARED_SLOT_CAPACITY; i++) {
      const cid = `other-${i}`
      t().ads.push({ ...adBody, id: `ad-${i}`, archived_at: null, campaign_id: cid, campaign: { ...t().promotion_campaigns[0], id: cid, name: cid } })
    }
  }
  it('lets campaigns share a slot, and refuses one more than it holds', async () => {
    Object.assign(t().promotion_campaigns[1], { status: 'agreed', starts_on: '2027-01-20', ends_on: '2027-02-20' })
    expect((await createAd(req(adBody))).status).toBe(200)
    t().ads.pop()
    fillHomepage()
    Object.assign(t().promotion_campaigns[1], { status: 'agreed', starts_on: '2027-01-20', ends_on: '2027-02-20' })
    const res = await createAd(req(adBody))
    expect(res.status).toBe(409)
    expect((await res.json()).error).toContain('is full')
  })
  it('allows preparing an advert at offer stage, then refuses the dates if they clash', async () => {
    expect((await createAd(req(adBody))).status).toBe(200)
    Object.assign(t().ads.at(-1), { archived_at: null, campaign: t().promotion_campaigns[1] })
    fillHomepage()
    expect((await saveCampaign(req({ ...form, status: 'agreed' }), p(TWO))).status).toBe(409)
    expect((await saveCampaign(req({ ...form, status: 'agreed', starts_on: '2027-02-01', ends_on: '2027-02-28' }), p(TWO))).status).toBe(200)
  })
  it('will not move a campaign advert into a house slot, or delete it', async () => {
    expect((await patchAd(req({ placements: ['article'] }), p(AD))).status).toBe(400)
    expect((await deleteAd(req(), p(AD))).status).toBe(409)
    expect(t().ads).toHaveLength(2)
  })
})

describe('tracking', () => {
  const hit = (ua = 'Mozilla/5.0 (iPhone)') => track(req({ ad_id: AD, event: 'click', placement: 'promoted_home', page_path: '/?q=secret', session_id: 'session-12345' }, { 'user-agent': ua }))
  it('counts a click once and stores nothing about the visitor', async () => {
    await hit(); await hit()
    const keys = new Set(t().ad_events.map((e: any) => e.dedupe_key))
    expect(keys.size).toBe(1)
    const { id: _id, created_at: _c, ...stored } = t().ad_events[0]
    expect(Object.keys(stored).sort()).toEqual(['ad_id', 'dedupe_key', 'event_type', 'page_path', 'placement'])
    expect(JSON.stringify(stored)).not.toMatch(/session-12345|iPhone|secret/)
  })
  it('counts nothing before, after or outside an active campaign, or from bots', async () => {
    await hit('Googlebot/2.1')
    vi.setSystemTime(new Date('2027-01-09T12:00:00Z')); await hit()
    vi.setSystemTime(new Date('2027-02-01T00:00:00Z')); await hit()
    vi.setSystemTime(new Date('2027-01-15T12:00:00Z'))
    t().promotion_campaigns[0].status = 'cancelled'; await hit()
    expect(t().ad_events ?? []).toEqual([])
  })
})

describe('newsletter approval', () => {
  const sentHtml = () => (send.mock.calls[0] as any[])[0].html_content as string

  it('changing the sponsor takes the issue out of approved', async () => {
    expect((await patchIssue(req({ sponsor_ad_id: null }), p(ISSUE))).status).toBe(200)
    expect(t().newsletters[0].status).toBe('review')
    expect(await sendApprovedManualNewsletter(db.current.client, ISSUE)).toMatchObject({ ok: false, reason: 'not_ready' })
    expect(send).not.toHaveBeenCalled()
  })
  it('changing the advert or its campaign also needs a fresh approval', async () => {
    await patchAd(req({ title: 'New wording' }), p(SPONSOR))
    expect(t().newsletters[0].status).toBe('review')
    expect((await approveIssue(req(), p(ISSUE))).status).toBe(200)
    await saveCampaign(req(form), p(ONE))
    expect(t().newsletters[0].status).toBe('review')
  })
  it('refuses a sponsor that cannot run in that issue, at choosing and at approval', async () => {
    expect((await patchIssue(req({ sponsor_ad_id: AD }), p(ISSUE))).status).toBe(400)
    t().promotion_campaigns[0].status = 'paused'
    const res = await approveIssue(req(), p(ISSUE))
    expect(res.status).toBe(400)
    expect((await res.json()).error).toContain('Sponsored slot')
  })
  it('sends an approved sponsor, labelled', async () => {
    expect(await sendApprovedManualNewsletter(db.current.client, ISSUE)).toMatchObject({ ok: true, sponsorLeftOut: null })
    expect(sentHtml()).toContain('Ad · Sponsored')
    expect(t().newsletters[0].sponsor_ad_id).toBe(SPONSOR)
  })
  it('still sends the issue, without the advert, if the campaign ended after approval', async () => {
    vi.setSystemTime(new Date('2027-02-01T09:00:00Z'))
    const result = await sendApprovedManualNewsletter(db.current.client, ISSUE)
    expect(result).toMatchObject({ ok: true, sponsorLeftOut: expect.stringContaining('ended') })
    expect(sentHtml()).not.toContain('Ad · Sponsored')
    expect(t().newsletters[0].sponsor_ad_id).toBeNull()
  })
  it('cannot change an issue that has gone out', async () => {
    t().newsletters[0].status = 'sent'
    expect((await patchIssue(req({ sponsor_ad_id: null }), p(ISSUE))).status).toBe(409)
  })
  it('sends each issue once, whoever presses send', async () => {
    const [a, b] = await Promise.all([sendApprovedManualNewsletter(db.current.client, ISSUE), sendApprovedManualNewsletter(db.current.client, ISSUE)])
    expect(send).toHaveBeenCalledTimes(1)
    expect([a, b].filter(r => r.ok)).toHaveLength(1)
  })
  it('stays locked after an unclear failure, until someone approves it again', async () => {
    send.mockRejectedValueOnce(new Error('socket hang up'))
    await expect(sendApprovedManualNewsletter(db.current.client, ISSUE)).rejects.toThrow()
    expect(await sendApprovedManualNewsletter(db.current.client, ISSUE)).toMatchObject({ ok: false, reason: 'already_sending' })
    expect((await approveIssue(req(), p(ISSUE))).status).toBe(200)
    expect(await sendApprovedManualNewsletter(db.current.client, ISSUE)).toMatchObject({ ok: true })
  })
  it('can simply be retried when the provider refused it', async () => {
    send.mockRejectedValueOnce(new Error('SendGrid mail/send error 500: x'))
    await expect(sendApprovedManualNewsletter(db.current.client, ISSUE)).rejects.toThrow()
    expect(await sendApprovedManualNewsletter(db.current.client, ISSUE)).toMatchObject({ ok: true })
  })
  it('adds a booked promotion and the site sponsor at approval, and labels both', async () => {
    Object.assign(t().newsletters[0], { status: 'review', sponsor_ad_id: null })
    Object.assign(t().promotion_campaigns[0], { newsletter_issue_on: '2027-01-17' })
    t().promotion_campaigns.push({ ...t().promotion_campaigns[0], id: 'brand', name: 'Brand', package: 'site_sponsor', newsletter_issue_on: null })
    t().ads.push({ ...t().ads[1], id: 'brand-ad', title: 'Brand Game', campaign_id: 'brand', placements: ['sponsor_newsletter'] })
    expect((await approveIssue(req(), p(ISSUE))).status).toBe(200)
    expect(t().newsletters[0]).toMatchObject({ sponsor_ad_id: SPONSOR, site_sponsor_ad_id: 'brand-ad', status: 'approved' })
    await sendApprovedManualNewsletter(db.current.client, ISSUE)
    expect(sentHtml()).toContain('Ad · Site sponsor')
    expect(sentHtml()).toContain('Ad · Sponsored')
    expect(sentHtml()).toContain('utm_content=sponsor_newsletter')
  })
  it('drops a site sponsor that can no longer run instead of blocking approval', async () => {
    Object.assign(t().newsletters[0], { status: 'review', site_sponsor_ad_id: 'gone' })
    expect((await approveIssue(req(), p(ISSUE))).status).toBe(200)
    expect(t().newsletters[0]).toMatchObject({ status: 'approved', site_sponsor_ad_id: null })
  })
})
