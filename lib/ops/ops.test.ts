import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeDb } from '@/lib/shop/test-utils/fake-supabase'

const db = vi.hoisted(() => ({ current: null as any }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => db.current.client }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/lib/promotion/launch', () => ({ launchCampaign: vi.fn(async () => ({ ok: true, startsOn: '2027-01-01', endsOn: '2027-01-31', issueOn: null })) }))
vi.mock('@/lib/email/promotion-enquiry', () => ({ sendEmail: vi.fn(async () => true) }))
const notify = vi.hoisted(() => ({ notifyAdmin: vi.fn(async () => true) }))
vi.mock('@/lib/email/adminNotify', () => notify)
vi.mock('./weekly-report', async original => ({ ...(await original<typeof import('./weekly-report')>()), buildWeeklyReport: vi.fn(async () => ({ weekStart: '2027-01-04', weekEnd: '2027-01-10', revenue: null, enquiries: null, traffic: null, google: null, newsletter: null, affiliateClicks: null, merged: null, problems: ['Revenue could not be read: down'] })) }))

import { launchCampaign } from '@/lib/promotion/launch'
import { GET, POST } from '@/app/api/ops/[...path]/route'
import { POST as cron } from '@/app/api/cron/operations/route'
import { completeEnded, sendOnce, weeklyReport } from './daily'
import { OPERATIONS } from './operations'
import { hashToken, newToken, SCOPE_KEYS } from './tokens'
import { weeklyReportText, buildWeeklyReport } from './weekly-report'

const ID = '11111111-1111-4111-8111-111111111111'
const token = newToken()
const call = (method: 'GET' | 'POST', path: string, body?: object, t = token) =>
  (method === 'GET' ? GET : POST)(new Request(`http://localhost/api/ops/${path}`, { method, headers: { authorization: `Bearer ${t}` }, body: body && JSON.stringify(body) }), { params: Promise.resolve({ path: path.split('?')[0].split('/') }) })
const grant = (scopes: string[], over = {}) => {
  db.current.tables.ops_tokens = [{ id: 't1', name: 'Grok', token_hash: hashToken(token), scopes, expires_at: new Date(Date.now() + 1e9).toISOString(), revoked_at: null, ...over }]
}
beforeEach(() => { db.current = createFakeDb(); vi.clearAllMocks() })

describe('Grok tokens', () => {
  it('rejects missing, wrong, expired and revoked tokens', async () => {
    grant([...SCOPE_KEYS])
    expect((await call('GET', 'campaigns', undefined, newToken())).status).toBe(401)
    expect((await call('GET', 'campaigns', undefined, '')).status).toBe(401)
    grant([...SCOPE_KEYS], { expires_at: new Date(Date.now() - 1).toISOString() })
    expect((await call('GET', 'campaigns')).status).toBe(401)
    grant([...SCOPE_KEYS], { revoked_at: new Date().toISOString() })
    expect((await call('GET', 'campaigns')).status).toBe(401)
  })
  it('stores only a hash', () => {
    grant([])
    expect(JSON.stringify(db.current.tables.ops_tokens)).not.toContain(token)
  })
  it('allows only what its scopes say, and records refusals', async () => {
    grant(['reports:read'])
    expect((await call('GET', 'campaigns')).status).toBe(200)
    expect((await call('POST', `campaigns/${ID}/launch`)).status).toBe(403)
    expect((await call('POST', 'prospects', { name: 'x', contact_source: 'y' })).status).toBe(403)
    expect(launchCampaign).not.toHaveBeenCalled()
    expect(db.current.tables.ops_audit_log.map((a: any) => a.action)).toEqual(['denied', 'denied'])
  })
  it('records every change before making it, without copying its contents', async () => {
    grant(['campaigns:launch', 'sales:write'])
    expect((await call('POST', `campaigns/${ID}/launch`)).status).toBe(200)
    await call('POST', 'prospects', { name: 'Secret Show', contact_source: 'Site' })
    expect(db.current.tables.ops_audit_log).toHaveLength(2)
    expect(JSON.stringify(db.current.tables.ops_audit_log)).not.toContain('Secret Show')
  })
  it('does nothing when the audit log is down', async () => {
    grant(['campaigns:launch'])
    const real = db.current.client.from
    db.current.client.from = (t: string) => { if (t === 'ops_audit_log') throw new Error('down'); return real(t) }
    expect((await call('POST', `campaigns/${ID}/launch`)).status).toBe(500)
    expect(launchCampaign).not.toHaveBeenCalled()
  })
  it('has no way to delete, refund, publish, send the newsletter or change settings', async () => {
    expect(OPERATIONS.map(o => `${o.method} ${o.path}`).join('\n')).not.toMatch(/DELETE|refund|publish|send|token|setting|subscriber/i)
    grant([...SCOPE_KEYS])
    expect((await call('GET', 'nope')).status).toBe(404)
    expect((await call('POST', 'campaigns/not-a-uuid/launch')).status).toBe(404)
  })
  it('podcasts from Grok are always unpublished drafts', async () => {
    grant(['content:draft'])
    const draft = { title: 'New Show', description: 'A description that is long enough to be useful to an editor.' }
    expect((await call('POST', 'podcasts', { ...draft, is_published: true })).status).toBe(400)
    expect((await call('POST', 'podcasts', draft)).status).toBe(201)
    expect(db.current.tables.podcasts[0]).toMatchObject({ is_published: false, slug: 'new-show' })
    expect((await call('POST', 'podcasts', draft)).status).toBe(409)
  })
  it('cannot disturb an approved newsletter', async () => {
    grant(['content:draft'])
    const { nextSunday } = await import('@/lib/newsletter/week')
    db.current.tables.newsletters = [{ id: 'n1', publication_date: nextSunday(), status: 'approved', issue_number: 9 }]
    expect((await call('POST', 'newsletter/picks', { podcast_name: 'Show', description: 'A long enough description.' })).status).toBe(409)
    expect(db.current.tables.newsletters[0].status).toBe('approved')
  })
})

describe('daily job', () => {
  it('needs the shared secret', async () => {
    vi.stubEnv('SHOP_CRON_SECRET', 'a-long-enough-secret')
    const hit = (s: string) => cron(new Request('http://localhost', { method: 'POST', headers: { authorization: `Bearer ${s}` } }))
    expect((await hit('')).status).toBe(401)
    expect((await hit('b-long-enough-secret')).status).toBe(401)
    vi.unstubAllEnvs()
  })
  it('sends the weekly report once a week, and tries again if sending failed', async () => {
    const monday = new Date('2027-01-11T07:10:00Z')
    notify.notifyAdmin.mockResolvedValueOnce(false)
    expect(await weeklyReport(db.current.client, monday)).toEqual({ weekly: 'failed' })
    expect(await weeklyReport(db.current.client, new Date('2027-01-12T07:10:00Z'))).toEqual({ weekly: 'sent' })
    expect(vi.mocked(buildWeeklyReport).mock.calls[1][1]!.toISOString().slice(0, 10)).toBe('2027-01-11') // same week, sent a day late
    expect(await weeklyReport(db.current.client, new Date('2027-01-13T07:10:00Z'))).toEqual({ weekly: 'already' })
    expect(await weeklyReport(db.current.client, new Date('2027-01-15T07:10:00Z'))).toEqual({ weekly: 'not due' })
    expect(notify.notifyAdmin).toHaveBeenCalledTimes(2)
  })
  it('sendOnce releases its claim when the send throws', async () => {
    await expect(sendOnce(db.current.client, 'k', async () => { throw new Error('x') })).rejects.toThrow()
    expect(await sendOnce(db.current.client, 'k', async () => true)).toBe('sent')
  })
  it('leaves a week for a late renewal before completing a campaign', async () => {
    db.current.tables.promotion_campaigns = [{ id: 'a', status: 'active', ends_on: '2027-01-01' }, { id: 'b', status: 'active', ends_on: '2027-01-08' }]
    await completeEnded(db.current.client, new Date('2027-01-11T07:00:00Z'))
    expect(db.current.tables.promotion_campaigns.map((c: any) => c.status)).toEqual(['completed', 'active'])
  })
  it('says what it does not know instead of showing zeros', async () => {
    const text = weeklyReportText(await buildWeeklyReport({} as any))
    expect(text).toContain('Revenue could not be read')
    expect(text).toContain('Google search: not available')
    expect(text).not.toMatch(/£0/)
  })
})
