import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeDb } from '@/lib/shop/test-utils/fake-supabase'

const db = vi.hoisted(() => ({ current: null as any }))
const issueConfirmation = vi.hoisted(() => vi.fn(async () => true))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => db.current.client }))
vi.mock('@/lib/newsletter/confirmation', () => ({ issueConfirmation }))

import { POST } from './route'

const rows = (): any[] => db.current.tables.newsletter_subscribers
const signUp = async (body: object) => {
  const res = await POST(new Request('http://localhost/api/newsletter', { method: 'POST', body: JSON.stringify({ consent: true, ...body }) }))
  return { status: res.status, body: await res.json() }
}
const OK = { status: 200, body: { ok: true, confirmation_required: true } }

beforeEach(() => {
  db.current = createFakeDb()
  db.current.tables.newsletter_subscribers = []
  issueConfirmation.mockClear()
})

describe('campaign tags on signup', () => {
  it('stores them with the source on a new, still pending subscriber', async () => {
    expect(await signUp({ email: 'a@example.com', source: 'blog-post-inline', utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'bio' })).toEqual(OK)
    expect(rows()[0]).toMatchObject({ status: 'pending', source: 'blog-post-inline', utm_source: 'instagram', utm_medium: 'social', utm_campaign: 'bio' })
  })
  it('never changes an existing subscriber, and answers the same', async () => {
    for (const status of ['active', 'pending', 'unsubscribed', 'bounced', 'suppressed']) {
      const before = { id: status, email: `${status}@example.com`, status, source: 'footer', confirm_sent_at: new Date().toISOString() }
      rows().push({ ...before })
      expect(await signUp({ email: before.email, source: 'bookshop', utm_source: 'x' })).toEqual(OK)
      expect(rows().find(r => r.id === status)).toEqual(before)
    }
  })
  it('still signs people up if the columns are not there yet', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const client = db.current.client
    db.current = { ...db.current, client: { from: (n: string) => {
      const q = client.from(n)
      const insert = q.insert
      q.insert = (v: any) => 'utm_source' in v
        ? { select: () => ({ single: async () => ({ data: null, error: { code: 'PGRST204', message: 'no utm_source column' } }) }) }
        : insert(v)
      return q
    } } }
    expect(await signUp({ email: 'a@example.com', utm_source: 'x' })).toEqual(OK)
    expect(rows()).toHaveLength(1)
    expect(issueConfirmation).toHaveBeenCalledOnce()
  })
})

describe('asking for the Top 10 while still unconfirmed', () => {
  it('is noted for a pending subscriber only, keeping the original source', async () => {
    const now = new Date().toISOString()
    rows().push(
      { id: 'p', email: 'p@example.com', status: 'pending', source: 'footer', confirm_sent_at: now },
      { id: 'u', email: 'u@example.com', status: 'unsubscribed', source: 'footer', confirm_sent_at: now },
      { id: 'a', email: 'a@example.com', status: 'active', source: 'footer', confirm_sent_at: now },
    )
    for (const id of ['p', 'u', 'a']) expect(await signUp({ email: `${id}@example.com`, source: 'exit_intent' })).toEqual(OK)
    expect(rows().map(r => [r.status, r.source, r.source_detail])).toEqual([
      ['pending', 'footer', 'top10_requested'], ['unsubscribed', 'footer', undefined], ['active', 'footer', undefined],
    ])
    expect(issueConfirmation).not.toHaveBeenCalled() // cooldown still applies
  })
})
