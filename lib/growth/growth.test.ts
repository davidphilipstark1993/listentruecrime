import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeDb } from '@/lib/shop/test-utils/fake-supabase'
import { alertKey, needsAlert } from './alerts'
import { completedWeeks, reportWindows, ukDate, weekStart } from './dates'
import { HEADER, sheetRows } from './drive-export'
import { parseServiceAccount } from './google'
import { fetchRetry } from './http'
import { indexDaily, sumDimension, sumWindow, type DailyRecord } from './metrics'
import { metricLine } from './report'
import { isQualifiedLead, refundMovements, shopResult, tallyDaily } from './sources/database'
import { dailyFromGa4 } from './sources/ga4'
import { dailyFromRows, pickSite } from './sources/gsc'
import { chooseUrls } from './sources/inspection'
import { dailyFromCategories } from './sources/sendgrid'
import { dailySample, pageProblems, priorityUrls } from './sources/seo'
import { runSource } from './store'
import { redact, SourceError, type SourceRow } from './types'
import { buildWeek } from './weekly'

beforeEach(() => { vi.spyOn(console, 'log').mockImplementation(() => {}) })
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers() })

const source = (over: Partial<SourceRow>): SourceRow => ({
  source: 'gsc', status: 'ok', last_attempt_at: '', last_success_at: '2026-12-13T05:20:00Z', data_from: '2026-01-01', data_through: '2026-12-12',
  error_kind: null, error: null, warnings: [], detail: {}, alerted_key: null, alerted_at: null, ...over,
})
const rec = (r: Partial<DailyRecord>): DailyRecord => ({ source: 'gsc', metric: 'clicks', date: '2026-12-01', dimension: '', value: 1, ...r })

describe('dates', () => {
  it('uses the UK calendar day across the clock change', () => {
    expect(ukDate('2026-07-01T23:30:00Z')).toBe('2026-07-02') // BST
    expect(ukDate('2026-12-01T23:30:00Z')).toBe('2026-12-01') // GMT
  })
  it('makes adjacent, equal, non-overlapping windows', () => {
    expect(reportWindows('2026-12-12').slice(0, 2)).toEqual([
      { key: '7d', start: '2026-12-06', end: '2026-12-12' }, { key: '7d_prev', start: '2026-11-29', end: '2026-12-05' },
    ])
  })
  it('never includes the current week', () => {
    expect(weekStart('2026-12-13')).toBe('2026-12-07') // a Sunday
    expect(completedWeeks('2026-12-13', 1)[0]).toMatchObject({ start: '2026-11-30', end: '2026-12-06' })
    expect(completedWeeks('2026-12-14', 1)[0]).toMatchObject({ start: '2026-12-07', end: '2026-12-13' })
  })
})

describe('missing data is never zero', () => {
  const days = ['2026-12-10', '2026-12-11', '2026-12-12']
  it('returns a real zero only when every day is held', () => {
    const w = { start: days[0], end: days[2] }
    expect(sumWindow(indexDaily(days.map(date => rec({ date, value: 0 }))), 'gsc', 'clicks', w).value).toBe(0)
    expect(sumWindow(indexDaily(days.slice(1).map(date => rec({ date, value: 5 }))), 'gsc', 'clicks', w)).toEqual({ value: null, days: 2, expected: 3 })
  })
  it('shows blanks for a source that never synced', () => {
    expect(metricLine(new Map(), undefined, 'x', 'clicks').d7).toEqual({ current: null, previous: null, note: undefined })
  })
})

describe('search', () => {
  it('weights average position by impressions', () => {
    const daily = dailyFromRows([
      { keys: ['2026-12-11'], clicks: 1, impressions: 100, position: 10 },
      { keys: ['2026-12-12'], clicks: 1, impressions: 900, position: 20 },
    ]).map(d => rec({ ...d, dimension: '' }))
    const { payload } = buildWeek({ key: 'w', start: '2026-12-11', end: '2026-12-12' }, daily, [], [source({})])
    expect(payload.metrics.gsc.position).toBe(19) // a plain mean would say 15
    expect(payload.metrics.gsc.ctr).toBeCloseTo(0.002)
  })
  it('picks the domain property and ignores unverified ones', () => {
    expect(pickSite([{ siteUrl: 'https://listentruecrime.com/', permissionLevel: 'siteFullUser' }, { siteUrl: 'sc-domain:listentruecrime.com', permissionLevel: 'siteRestrictedUser' }])).toBe('sc-domain:listentruecrime.com')
    expect(pickSite([{ siteUrl: 'sc-domain:listentruecrime.com', permissionLevel: 'siteUnverifiedUser' }])).toBeNull()
    expect(pickSite([{ siteUrl: 'sc-domain:other.com', permissionLevel: 'siteOwner' }])).toBeNull()
  })
  it('inspects new URLs first, then the stalest, within the limit', () => {
    expect(chooseUrls(['a', 'b', 'c', 'd'], new Map([['a', '2026-12-02'], ['b', '2026-12-01']]), 3)).toEqual(['c', 'd', 'b'])
  })
})

describe('analytics', () => {
  it('counts eligible pages only, merges trailing slashes, and fills measured days', () => {
    const row = (date: string, path: string, v: string) => ({ dimensionValues: [{ value: date }, { value: path }], metricValues: [{ value: v }] })
    const out = dailyFromGa4([row('20261211', '/blog/a', '3'), row('20261211', '/blog/a/', '2'), row('20261211', '/other', '9')], new Set(['/blog/a']), '2026-12-11', '2026-12-12')
    const get = (metric: string, date: string, dimension?: string) => out.find(r => r.metric === metric && r.date === date && r.dimension === dimension)?.value
    expect(get('eligible_page_views', '2026-12-11')).toBe(5)
    expect(get('eligible_page_views', '2026-12-11', 'page:/blog/a')).toBe(5)
    expect(get('page_views', '2026-12-11')).toBe(14)
    expect(get('eligible_page_views', '2026-12-12')).toBe(0)
  })
})

describe('reconciliation', () => {
  it('affiliate totals equal the sum of pages and of stores', () => {
    const events = [['/a', 'uk'], ['/a', 'us'], ['/b', 'uk']].map(([p, m]) => ({ at: '2026-12-11T12:00:00Z', dimensions: [`page:${p}`, `store:${m}`] }))
    const rows = tallyDaily('clicks', events, '2026-12-11', '2026-12-12').map(r => rec({ ...r, source: 'affiliate_clicks', dimension: r.dimension ?? '' }))
    const w = { start: '2026-12-11', end: '2026-12-12' }
    const sum = (prefix: string) => sumDimension(rows, 'affiliate_clicks', 'clicks', prefix, w).reduce((n, [, v]) => n + v, 0)
    expect(sumWindow(indexDaily(rows), 'affiliate_clicks', 'clicks', w).value).toBe(3)
    expect([sum('page:'), sum('store:')]).toEqual([3, 3])
  })

  const order = (o: object) => ({ id: 'o1', paid_at: '2026-12-01T10:00:00Z', payment_status: 'paid', currency: 'gbp', total_pence: 2000, refunded_pence: 0, stripe_checkout_session_id: 'cs_live_x', ...o })
  const total = (r: ReturnType<typeof shopResult>, m: string) => r.daily!.filter(d => d.metric === m).reduce((n, d) => n + d.value, 0)

  it('keeps receipts gross and refunds separate, and leaves out test-mode and unpaid orders', () => {
    const r = shopResult([
      order({ payment_status: 'refunded', refunded_pence: 2000 }),
      order({ id: 'o2', stripe_checkout_session_id: 'cs_test_x' }),
      order({ id: 'o3', paid_at: null, payment_status: 'pending' }),
    ], [{ order_id: 'o1', created_at: '2026-12-03T10:00:00Z', type: 'stripe.refunded', message: 'Refunded 2000 of 2000 pence' }], '2026-12-12')
    expect(total(r, 'gross_receipts_pence')).toBe(2000)
    expect(total(r, 'refunds_pence')).toBe(2000)
    expect(r.daily!.find(d => d.metric === 'refunds_pence' && d.value)?.date).toBe('2026-12-03')
    expect(r.detail).toEqual({ test_mode_orders_excluded: 1 })
    expect(r.warnings).toEqual([])
  })
  it('warns when the refund log and the order disagree', () => {
    expect(shopResult([order({ refunded_pence: 500 })], [], '2026-12-12').warnings![0]).toMatch(/reconcile/)
  })
  it('reads webhook refunds as cumulative and admin refunds as single amounts', () => {
    const e = (type: string, message: string, t: string) => ({ order_id: 'o', type, message, created_at: t })
    expect(refundMovements([
      e('admin.refund', 'Refunded 300p (Stripe refund re_1)', '2026-12-01'),
      e('stripe.refunded', 'Refunded 300 of 2000 pence', '2026-12-02'),
      e('stripe.refunded', 'Refunded 1000 of 2000 pence', '2026-12-03'),
    ]).map(m => m.pence)).toEqual([300, 700])
  })
  it('ignores other sites that share the SendGrid account', () => {
    const rows = dailyFromCategories([{ date: '2026-12-06', stats: [{ name: 'newsletter-ours', metrics: { delivered: 200 } }, { name: 'spnm-outreach', metrics: { delivered: 999 } }] }], new Set(['newsletter-ours']), '2026-12-12')
    expect(rows.find(r => r.metric === 'delivered')?.value).toBe(200)
  })
  it('counts only paid-interest leads that have been taken forward', () => {
    expect(isQualifiedLead({ package_interest: 'featured', status: 'contacted' })).toBe(true)
    expect(isQualifiedLead({ package_interest: 'featured', status: 'new' })).toBe(false)
    expect(isQualifiedLead({ package_interest: 'newsletter', status: 'declined' })).toBe(false)
    expect(isQualifiedLead({ package_interest: 'free_listing', status: 'completed' })).toBe(false)
  })
})

describe('partial failure', () => {
  const ok = (value: number, dimension?: string) => async () => ({
    daily: [{ metric: 'clicks', date: '2026-12-12', value }, ...(dimension ? [{ metric: 'clicks', date: '2026-12-12', dimension, value }] : [])],
    range: { from: '2026-12-01', to: '2026-12-12' }, dataThrough: '2026-12-12',
  })
  const at = (iso: string) => () => new Date(iso)

  it('keeps the last good figures and dates when a later sync fails', async () => {
    const { client, tables } = createFakeDb()
    await runSource(client as any, 'gsc', ok(7), at('2026-12-13T05:00:00Z'))
    const status = await runSource(client as any, 'gsc', async () => { throw new SourceError('http', 'HTTP 500: boom', 500) }, at('2026-12-14T05:00:00Z'))
    expect(status).toBe('failed')
    expect(tables.growth_daily.map(r => r.value)).toEqual([7])
    expect(tables.growth_sources[0]).toMatchObject({ status: 'failed', error: 'HTTP 500: boom', data_through: '2026-12-12', last_success_at: '2026-12-13T05:00:00.000Z' })
  })
  it('does not stop other sources', async () => {
    const { client, tables } = createFakeDb()
    expect(await runSource(client as any, 'ga4', async () => { throw new Error('unexpected') })).toBe('failed')
    expect(await runSource(client as any, 'gsc', ok(1))).toBe('ok')
    expect(tables.growth_sources).toHaveLength(2)
  })
  it('is idempotent, and prunes rows that no longer exist', async () => {
    const { client, tables } = createFakeDb()
    await runSource(client as any, 'gsc', ok(5, 'page:/old'), at('2026-12-13T05:00:00Z'))
    await runSource(client as any, 'gsc', ok(6, 'page:/new'), at('2026-12-13T06:00:00Z'))
    await runSource(client as any, 'gsc', ok(6, 'page:/new'), at('2026-12-13T07:00:00Z'))
    expect(tables.growth_daily.map(r => [r.dimension, r.value]).sort()).toEqual([['', 6], ['page:/new', 6]])
  })
  it('keeps the history of point-in-time counts', async () => {
    const { client, tables } = createFakeDb()
    const gauge = (today: string, yesterday: string) => async () => ({
      daily: [{ metric: 'confirmed', date: yesterday, value: 0 }, { metric: 'active', date: today, value: 9 }], range: { from: yesterday, to: yesterday },
    })
    await runSource(client as any, 'subscribers', gauge('2026-12-12', '2026-12-11'), at('2026-12-12T05:00:00Z'))
    await runSource(client as any, 'subscribers', gauge('2026-12-13', '2026-12-12'), at('2026-12-13T05:00:00Z'))
    expect(tables.growth_daily.filter(r => r.metric === 'active').map(r => r.date)).toEqual(['2026-12-12', '2026-12-13'])
  })
  it('marks a week provisional while a live source lags, but not for one without access', () => {
    const w = { key: 'week:2026-11-30', start: '2026-11-30', end: '2026-12-06' }
    const all = ['gsc', 'affiliate_clicks', 'leads', 'shop', 'newsletter', 'subscribers', 'content', 'tasks'].map(s => source({ source: s }))
    const ga4 = source({ source: 'ga4', status: 'not_configured', error: 'no access', data_through: null })
    expect(buildWeek(w, [], [], [...all, ga4])).toMatchObject({ status: 'complete', payload: { gaps: { ga4: 'no access' } } })
    expect(buildWeek(w, [], [], [...all.slice(1), ga4, source({ data_through: '2026-12-04' })]).status).toBe('provisional')
  })
})

describe('http', () => {
  it('retries 5xx with backoff, then succeeds', async () => {
    const f = vi.fn().mockResolvedValueOnce(new Response('', { status: 503 })).mockResolvedValueOnce(new Response('ok'))
    vi.stubGlobal('fetch', f)
    expect(await (await fetchRetry('https://x', {}, { source: 't', baseMs: 1 })).text()).toBe('ok')
    expect(f).toHaveBeenCalledTimes(2)
  })
  it('gives up after the last attempt and never retries a refusal', async () => {
    const down = vi.fn(async () => new Response('', { status: 429 }))
    vi.stubGlobal('fetch', down)
    await expect(fetchRetry('https://x', {}, { source: 't', baseMs: 1, attempts: 3 })).rejects.toMatchObject({ kind: 'rate_limited' })
    expect(down).toHaveBeenCalledTimes(3)
    const refused = vi.fn(async () => new Response('', { status: 403 }))
    vi.stubGlobal('fetch', refused)
    await expect(fetchRetry('https://x', {}, { source: 't', baseMs: 1 })).rejects.toMatchObject({ kind: 'permission' })
    expect(refused).toHaveBeenCalledTimes(1)
  })
})

describe('secrets and alerts', () => {
  it('redacts addresses and credentials', () => {
    const out = redact('a@b.com Bearer abc.def SG.abc_123 sk_live_9 -----BEGIN PRIVATE KEY-----\nzzz')
    for (const leak of ['a@b.com', 'abc.def', 'SG.abc', 'sk_live_9', 'zzz']) expect(out).not.toContain(leak)
  })
  it('separates a missing key from a broken one, without echoing it', () => {
    expect(() => parseServiceAccount('')).toThrow(expect.objectContaining({ kind: 'not_configured' }))
    try { parseServiceAccount('{"private_key":"hunter2"'); expect.unreachable() } catch (e: any) {
      expect(e.kind).toBe('permission'); expect(e.message).not.toContain('hunter2')
    }
  })
  it('alerts once per problem, weekly while failing, and never for an unavailable feed', () => {
    const now = new Date('2026-12-13T06:00:00Z')
    const failed = source({ status: 'failed', error_kind: 'http' })
    const told = { alerted_key: alertKey(failed), alerted_at: '2026-12-12T06:00:00Z' }
    expect(needsAlert(failed, now)).toBe(true)
    expect(needsAlert({ ...failed, ...told }, now)).toBe(false)
    expect(needsAlert({ ...failed, ...told, alerted_at: '2026-12-05T06:00:00Z' }, now)).toBe(true)
    expect(needsAlert(source({ status: 'not_configured', error_kind: 'not_configured', alerted_key: 'not_configured:not_configured', alerted_at: '2026-01-01' }), now)).toBe(false)
    expect(needsAlert(source({ status: 'unavailable' }), now)).toBe(false)
    expect(needsAlert(source({}), now)).toBe(false)
  })
})

describe('export', () => {
  it('leaves unknown values blank with the reason, and keeps rows rectangular', () => {
    const rows = sheetRows([{ week_start: '2026-11-30', week_end: '2026-12-06', status: 'complete', computed_at: 't', payload: {
      metrics: { gsc: { clicks: null }, leads: { enquiries: 0 } }, breakdowns: { search_query: [{ key: '=1+1', value: 2, impressions: 9, position: 3 }] }, gaps: { gsc: 'no access' },
    } }], [])
    expect(rows.every(r => r.length === HEADER.length)).toBe(true)
    expect(rows[1].slice(4, 10)).toEqual(['clicks', '', '', '', '', 'no access'])
    expect(rows[2][6]).toBe(0)
  })
})

describe('site checks', () => {
  const page = (head: string) => `<title>T</title><meta name="description" content="d"/>${head}<h1>x</h1>`
  it('passes a good page and names each fault', () => {
    const url = 'https://listentruecrime.com/blog/a'
    expect(pageProblems(url, 200, page(`<link rel="canonical" href="${url}"/>`), null)).toEqual([])
    expect(pageProblems(url, 200, page('<link rel="canonical" href="https://listentruecrime.com/b"/><meta name="robots" content="noindex"/>'), null)).toEqual(['noindex but in sitemap', 'canonical points elsewhere'])
    expect(pageProblems(url, 308, '', null)).toEqual(['HTTP 308'])
  })
  it('keeps priority pages and rotates the rest without repeats', () => {
    const urls = Array.from({ length: 50 }, (_, i) => `u${i}`)
    const [a, b] = [dailySample(urls, '2026-12-12', 20), dailySample(urls, '2026-12-13', 20)]
    expect(new Set(a).size).toBe(20)
    expect(a.slice(0, 10)).toEqual(b.slice(0, 10))
    expect(a.slice(10)).not.toEqual(b.slice(10))
  })
  it('orders home, earning pages, then hubs, using sitemap URLs only', () => {
    const b = 'https://x.com'
    expect(priorityUrls([`${b}/podcasts/z`, `${b}/cases`, b], [`${b}/podcasts/z`, `${b}/gone`])).toEqual([b, `${b}/podcasts/z`, `${b}/cases`])
  })
})
