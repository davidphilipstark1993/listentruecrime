import { describe, expect, it, vi } from 'vitest'

// React's cache() only exists in the server build Next.js uses
vi.mock('react', async original => ({ ...(await original<object>()), cache: (fn: unknown) => fn }))

import { AD_PLACEMENTS, SHARED_SLOT_CAPACITY, getPlacement, placementsMatch } from '@/lib/ads/placements'
import { fitsSlot, toPublicAd, type PoolAd } from '@/lib/ads/queries'
import { pickFairly } from '@/lib/ads/rotation'
import { isLive } from '@/lib/ads/schedule'
import { adSchema } from '@/lib/ads/schema'
import { renderNewsletterHtml, renderNewsletterPlainText } from '@/lib/newsletter/render'
import { addDays, campaignState, ukMidnight, ukToday, withinCampaign, type PromotionCampaign } from './campaigns'
import { campaignSchema } from './campaign-schema'
import { findConflicts, slotAvailability, type PlacedAd } from './inventory'
import { sponsorProblem, toNewsletterSponsor } from './newsletter-sponsor'
import { promotionPackages } from './packages'
import { relevantToCategory } from './relevance'
import { csvCell, monthRange, reportCsv } from './report'

process.env.NEXT_PUBLIC_SUPABASE_URL ??= 'https://example.supabase.co'

const at = (iso: string) => new Date(iso)
const running = { status: 'active' as const, starts_on: '2027-01-10', ends_on: '2027-01-31' }

const ad = (over: Partial<PoolAd> = {}): PoolAd => ({
  id: 'a1', created_at: '', updated_at: '', title: 'Test Show', description: 'A show', destination_url: 'https://testshow.example/',
  button_text: 'Listen now', image_path: 'x.jpg', image_alt: null, image_width: 1400, image_height: 1400,
  placements: ['promoted_home'], sort_order: 10, is_active: true, starts_at: null, ends_at: null, utm_campaign: null, archived_at: null,
  campaign_id: 'c1',
  campaign: { ...running, podcast_id: 'p1', podcast: { slug: 'test-show', country: 'UK', case_types: ['Cold Case'] } },
  ...over,
})

describe('public prices', () => {
  it('are unchanged', () => {
    expect(promotionPackages.map(p => [p.id, p.price])).toEqual([['featured', '£49 / month'], ['newsletter', '£75'], ['package', '£149']])
  })
})

describe('campaign dates', () => {
  it('finds UK midnight in winter, summer and on both clock-change days', () => {
    expect(ukMidnight('2027-01-10').toISOString()).toBe('2027-01-10T00:00:00.000Z')
    expect(ukMidnight('2027-07-01').toISOString()).toBe('2027-06-30T23:00:00.000Z')
    expect(ukMidnight('2027-03-28').toISOString()).toBe('2027-03-28T00:00:00.000Z')
    expect(ukMidnight('2027-03-29').toISOString()).toBe('2027-03-28T23:00:00.000Z')
    expect(ukMidnight('2027-10-31').toISOString()).toBe('2027-10-30T23:00:00.000Z')
    expect(ukMidnight('2027-11-01').toISOString()).toBe('2027-11-01T00:00:00.000Z')
  })
  it('uses the UK day, not the UTC day', () => expect(ukToday(at('2027-06-30T23:30:00Z'))).toBe('2027-07-01'))
  it('adds days across a year end', () => expect(addDays('2026-12-31', 1)).toBe('2027-01-01'))
})

describe('campaignState', () => {
  it('only runs between the agreed dates, both inclusive', () => {
    expect(campaignState(running, at('2027-01-09T23:59:59Z'))).toBe('scheduled')
    expect(campaignState(running, at('2027-01-10T00:00:00Z'))).toBe('live')
    expect(campaignState(running, at('2027-01-31T23:59:59Z'))).toBe('live')
    expect(campaignState(running, at('2027-02-01T00:00:00Z'))).toBe('ended')
  })
  it('never treats an offer or an agreement as running', () => {
    for (const status of ['draft', 'offer_sent', 'agreed', 'paused', 'completed', 'cancelled'] as const) {
      expect(campaignState({ ...running, status }, at('2027-01-15T12:00:00Z'))).toBe(status)
    }
  })
})

describe('expiry of campaign adverts', () => {
  const liveAt = (a: PoolAd, iso: string) => { const w = withinCampaign(a); return Boolean(w && isLive(w, at(iso))) }

  it('starts and stops with the campaign, with no job needed', () => {
    expect(liveAt(ad(), '2027-01-09T23:59:59Z')).toBe(false)
    expect(liveAt(ad(), '2027-01-10T00:00:00Z')).toBe(true)
    expect(liveAt(ad(), '2027-01-31T23:59:59Z')).toBe(true)
    expect(liveAt(ad(), '2027-02-01T00:00:00Z')).toBe(false)
  })
  it('an advert can shorten its campaign but never extend it', () => {
    expect(liveAt(ad({ ends_at: '2027-01-20T00:00:00Z' }), '2027-01-21T00:00:00Z')).toBe(false)
    expect(liveAt(ad({ ends_at: '2028-01-01T00:00:00Z', starts_at: '2020-01-01T00:00:00Z' }), '2027-02-02T00:00:00Z')).toBe(false)
  })
  it('is off for any other status, and when the campaign cannot be read', () => {
    for (const status of ['draft', 'offer_sent', 'agreed', 'paused', 'completed', 'cancelled'] as const) {
      expect(withinCampaign(ad({ campaign: { ...ad().campaign!, status } }))).toBeNull()
    }
    expect(withinCampaign(ad({ campaign: null }))).toBeNull()
  })
  it('leaves house adverts alone', () => {
    const house = ad({ campaign_id: null, campaign: null })
    expect(withinCampaign(house)).toBe(house)
  })
})

describe('slots', () => {
  const home = getPlacement('promoted_home')!
  const profile = getPlacement('promoted_profile')!
  const category = getPlacement('promoted_category')!

  it('keeps house and campaign adverts apart', () => {
    expect(fitsSlot(ad(), home)).toBe(true)
    expect(fitsSlot(ad({ campaign_id: null, campaign: null }), home)).toBe(false)
    expect(fitsSlot(ad({ placements: ['article'] }), getPlacement('article')!)).toBe(false)
    expect(placementsMatch(['promoted_home', 'article'], true)).toBe(false)
  })
  it('shows the profile badge on that podcast only', () => {
    const a = ad({ placements: ['promoted_profile'] })
    expect(fitsSlot(a, profile, { podcastId: 'p1' })).toBe(true)
    expect(fitsSlot(a, profile, { podcastId: 'p2' })).toBe(false)
    expect(fitsSlot(a, profile)).toBe(false)
  })
  it('shows on relevant categories only, never score-based ones', () => {
    const a = ad({ placements: ['promoted_category'] })
    const on = (slug: string) => fitsSlot(a, category, { isRelevant: p => relevantToCategory(p, slug) })
    expect(on('cold-cases')).toBe(true)
    expect(on('uk-crime')).toBe(true)
    expect(on('fraud-scams')).toBe(false)
    expect(on('cults')).toBe(false)
    expect(on('binge-worthy')).toBe(false)
  })
  it('every promoted slot holds exactly one advert', () => {
    expect(AD_PLACEMENTS.filter(p => p.promoted && p.maxAds !== 1)).toEqual([])
  })
  it('marks links as sponsored and tags them, except links to this site', () => {
    const out = toPublicAd(ad(), 'promoted_home')
    expect(out.sponsored).toBe(true)
    expect(out.rel).toBe('sponsored noopener')
    expect(out.href).toContain('utm_medium=promoted')
    const own = toPublicAd(ad({ destination_url: 'https://www.listentruecrime.com/podcasts/test-show' }), 'promoted_home')
    expect(own.href).toBe('https://www.listentruecrime.com/podcasts/test-show')
    expect(own.rel).toBe('sponsored noopener')
    const house = toPublicAd(ad({ campaign_id: null, campaign: null, destination_url: 'https://softplaynearme.co.uk/' }), 'article')
    expect([house.sponsored, house.rel]).toEqual([false, 'noopener'])
    expect(house.href).toContain('utm_medium=cross_promo')
  })
  it('rejects a mismatched advert when saving', () => {
    const base = {
      title: 'T', destination_url: 'https://x.example/', button_text: 'Go', image_path: '11111111-1111-4111-8111-111111111111.jpg',
      image_width: 1400, image_height: 1400,
    }
    const id = '22222222-2222-4222-8222-222222222222'
    expect(adSchema.safeParse({ ...base, placements: ['promoted_home'] }).success).toBe(false)
    expect(adSchema.safeParse({ ...base, placements: ['article'], campaign_id: id }).success).toBe(false)
    expect(adSchema.safeParse({ ...base, placements: ['promoted_home'], campaign_id: id }).success).toBe(true)
    expect(adSchema.safeParse({ ...base, placements: ['article'] }).success).toBe(true)
  })
})

describe('inventory', () => {
  const c = (id: string, over = {}) => ({ id, name: id, podcast_id: `pod-${id}`, ...running, ...over })
  const placed = (id: string, campaign: ReturnType<typeof c>, placements = ['promoted_home']): PlacedAd => ({ id, title: id, placements, campaign_id: campaign.id, campaign })

  it('blocks a second campaign in a single-campaign slot on overlapping dates, including one shared day', () => {
    const taken = [placed('x', c('one'), ['sponsor_home'])]
    const clash = (over: object, placement = 'sponsor_home') => findConflicts({ campaign: c('two', over), placements: [placement] }, taken)
    expect(clash({})).toHaveLength(1)
    expect(clash({ starts_on: '2027-01-31', ends_on: '2027-02-28' })).toHaveLength(1)
    expect(clash({ starts_on: '2027-02-01', ends_on: '2027-02-28' })).toEqual([])
    expect(clash({}, 'sponsor_best')).toEqual([])
  })
  it('shares website slots between at least 15 campaigns, then says they are full', () => {
    const taken = Array.from({ length: SHARED_SLOT_CAPACITY }, (_, i) => placed(`ad${i}`, c(`c${i}`)))
    const target = { campaign: c('new'), placements: ['promoted_home'] }
    expect(SHARED_SLOT_CAPACITY).toBeGreaterThanOrEqual(15)
    expect(findConflicts(target, taken.slice(1))).toEqual([])
    expect(findConflicts(target, taken)[0]).toMatch(/full/)
    expect(slotAvailability(taken.slice(3), '2027-01-15', AD_PLACEMENTS).find(s => s.key === 'promoted_home')).toMatchObject({ booked: SHARED_SLOT_CAPACITY - 3, free: 3 })
    expect(slotAvailability(taken, '2028-01-15', AD_PLACEMENTS).every(s => s.booked === 0)).toBe(true)
  })
  it('gives every campaign sharing a slot the same share of page views', () => {
    const items = Array.from({ length: 15 }, (_, i) => i)
    const seen = items.map(() => 0)
    for (let v = 0; v < 1500; v++) for (const i of pickFairly(items, 2, v / 1500)) seen[i]++
    expect(Math.max(...seen) - Math.min(...seen)).toBeLessThanOrEqual(2)
    expect(new Set(pickFairly(items, 2, 0.999)).size).toBe(2)
    expect(pickFairly([], 1, 0.5)).toEqual([])
  })
  it('offers and cancelled campaigns reserve nothing', () => {
    for (const status of ['offer_sent', 'draft', 'cancelled', 'completed']) {
      expect(findConflicts({ campaign: c('two'), placements: ['promoted_home'] }, [placed('x', c('one', { status }))])).toEqual([])
    }
  })
  it('blocks two adverts of one campaign in one slot, but not an advert against itself', () => {
    const one = c('one')
    expect(findConflicts({ campaign: one, placements: ['promoted_home'], adId: '' }, [placed('x', one)])).toHaveLength(1)
    expect(findConflicts({ campaign: one, placements: ['promoted_home'], adId: 'x' }, [placed('x', one)])).toEqual([])
    expect(findConflicts({ campaign: one, placements: ['promoted_home'] }, [placed('x', one)])).toEqual([])
  })
  it('profile slots only clash for the same podcast', () => {
    const taken = [placed('x', c('one'), ['promoted_profile'])]
    expect(findConflicts({ campaign: c('two'), placements: ['promoted_profile'] }, taken)).toEqual([])
    expect(findConflicts({ campaign: c('two', { podcast_id: 'pod-one' }), placements: ['promoted_profile'] }, taken)).toHaveLength(1)
  })
})

describe('campaignSchema', () => {
  const base = {
    name: 'Show', podcast: null, package: 'featured', status: 'offer_sent', starts_on: null, ends_on: null, accepted_on: null, is_trial: false,
    agreed_price_pence: null, renewal_consent: 'not_asked', renewal_consent_on: null, payment_status: 'none', payment_reference: null, admin_notes: null,
  }
  const errors = (over: object) => {
    const r = campaignSchema.safeParse({ ...base, ...over })
    return r.success ? [] : Object.keys(r.error.flatten().fieldErrors).sort()
  }
  it('accepts an offer with nothing agreed', () => expect(errors({})).toEqual([]))
  it('needs an explicit acceptance before agreed', () => expect(errors({ status: 'agreed' })).toEqual(['accepted_on']))
  it('needs listing, dates and acceptance before running', () => {
    expect(errors({ status: 'active' })).toEqual(['accepted_on', 'ends_on', 'podcast', 'starts_on'])
    expect(errors({ status: 'active', podcast: 'show', accepted_on: '2027-01-01', starts_on: '2027-01-10', ends_on: '2027-01-31' })).toEqual([])
  })
  it('rejects reversed, impossible and malformed dates', () => {
    expect(errors({ starts_on: '2027-02-02', ends_on: '2027-02-01' })).toEqual(['ends_on'])
    expect(errors({ starts_on: '2027-02-31' })).toEqual(['starts_on'])
    expect(errors({ starts_on: '2027-13-01' })).toEqual(['starts_on'])
    expect(errors({ starts_on: 'tomorrow' })).toEqual(['starts_on'])
  })
  it('needs a reference for invoiced or paid, and a date for renewal consent', () => {
    expect(errors({ payment_status: 'paid' })).toEqual(['payment_reference'])
    expect(errors({ payment_status: 'waived' })).toEqual([])
    expect(errors({ renewal_consent: 'given' })).toEqual(['renewal_consent_on'])
  })
  it('rejects a price that is not a number', () => expect(errors({ agreed_price_pence: Number.NaN })).toEqual(['agreed_price_pence']))
  it('takes a slug from a pasted page address', () => {
    expect(campaignSchema.parse({ ...base, podcast: 'https://www.listentruecrime.com/podcasts/My-Show/?x=1' }).podcast).toBe('my-show')
  })
})

describe('newsletter sponsor', () => {
  const a = ad({ placements: ['newsletter_sponsor'] })
  const now = at('2027-01-15T12:00:00Z')
  it('needs a running campaign that covers the issue date', () => {
    expect(sponsorProblem(a, running, '2027-01-17', now)).toBeNull()
    expect(sponsorProblem(a, running, '2027-02-07', now)).toMatch(/outside/)
    expect(sponsorProblem(a, running, '2027-01-31', at('2027-02-01T09:00:00Z'))).toMatch(/ended/)
    expect(sponsorProblem(a, { ...running, status: 'paused' }, '2027-01-17', now)).toMatch(/not active/)
    expect(sponsorProblem({ ...a, is_active: false }, running, '2027-01-17', now)).toMatch(/switched off/)
    expect(sponsorProblem(ad(), running, '2027-01-17', now)).toMatch(/not set up/)
    expect(sponsorProblem({ ...a, campaign_id: null }, null, '2027-01-17', now)).toMatch(/not linked/)
    expect(sponsorProblem(null, null, '2027-01-17', now)).toMatch(/no longer exists/)
  })
  it('is labelled as an ad in both versions, after the five picks, and escaped', () => {
    const items = [1, 2, 3, 4, 5].map(position => ({
      position, title: `Pod ${position}`, slug: null, artworkUrl: null, hosts: null, format: null, episodeCount: null, score: null, blurb: '',
      appleUrl: null, spotifyUrl: null, websiteUrl: null, listenUrl: null,
    }))
    const sponsor = toNewsletterSponsor(ad({ title: 'Show <b>X</b>', placements: ['newsletter_sponsor'] }))
    const html = renderNewsletterHtml({ title: 'Issue', items, conclusion: 'BYE', sponsor })
    expect(html).toContain('Ad · Sponsored')
    expect(html).toContain('Show &lt;b&gt;X&lt;/b&gt;')
    expect(html.indexOf('Pod 5')).toBeLessThan(html.indexOf('Ad · Sponsored'))
    expect(html.indexOf('Ad · Sponsored')).toBeLessThan(html.indexOf('BYE'))
    expect(renderNewsletterPlainText({ title: 'Issue', items, sponsor })).toContain('SPONSORED (Ad)')
    expect(renderNewsletterHtml({ title: 'Issue', items })).not.toContain('Sponsored')
  })
})

describe('report', () => {
  const campaign = {
    ...running, id: 'c1', name: '=HYPERLINK("x")', is_trial: true, agreed_price_pence: 4900, payment_status: 'paid', payment_reference: 'INV-SECRET',
    admin_notes: 'PRIVATE-NOTE',
  } as PromotionCampaign
  it('works out month ends, including February and bad input', () => {
    expect(monthRange('2027-02')).toEqual({ month: '2027-02', from: '2027-02-01', to: '2027-02-28' })
    expect(monthRange('2028-02').to).toBe('2028-02-29')
    expect(monthRange('2026-12').to).toBe('2026-12-31')
    expect(monthRange('2027-13', at('2027-06-05T00:00:00Z')).month).toBe('2027-06')
  })
  it('defuses formulas and quotes cells', () => {
    expect(csvCell('=1+1')).toBe("'=1+1")
    expect(csvCell('a,"b"')).toBe('"a,""b"""')
    expect(csvCell(5)).toBe('5')
  })
  it('totals placements, and leaves out private fields', () => {
    const csv = reportCsv(campaign, 'Test Show', {
      month: '2027-01', from: '2027-01-01', to: '2027-01-31', impressions: 300, clicks: 6,
      rows: [
        { day: '2027-01-10', adId: 'a', ad: 'Show', placement: 'promoted_home', impressions: 100, clicks: 2 },
        { day: '2027-01-11', adId: 'a', ad: 'Show', placement: 'promoted_home', impressions: 200, clicks: 4 },
      ],
      newsletters: [{ issue: 30, sentAt: '2027-01-17T09:00:00Z', ad: 'Show', clicks: null }],
    })
    expect(csv).toContain('Promoted: homepage,300,6,2.00%')
    expect(csv).toContain('30,2027-01-17,Show,Not recorded by the email provider')
    expect(csv).toContain('no listener numbers or rankings are promised')
    expect(csv).toContain("\"'=HYPERLINK")
    expect(csv).not.toMatch(/INV-SECRET|PRIVATE-NOTE|4900|49\.00/)
  })
})
