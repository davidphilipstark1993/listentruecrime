import { createSign, generateKeyPairSync } from 'crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeDb } from '@/lib/shop/test-utils/fake-supabase'

const db = vi.hoisted(() => ({ current: null as any }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => db.current.client }))
import { POST } from './route'

const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const body = JSON.stringify([{ email: 'a@example.com', event: 'unsubscribe' }])
const sign = (ts: string, payload: string) => createSign('sha256').update(ts + payload).sign(privateKey, 'base64')
const send = (payload: string, headers: Record<string, string>) => POST(new Request('http://x/api/webhooks/sendgrid', { method: 'POST', body: payload, headers }))
const header = (signature: string, ts: string) => ({ 'X-Twilio-Email-Event-Webhook-Signature': signature, 'X-Twilio-Email-Event-Webhook-Timestamp': ts })
const status = () => db.current.tables.newsletter_subscribers[0].status

beforeEach(() => {
  db.current = createFakeDb()
  db.current.tables.newsletter_subscribers = [{ id: '1', email: 'a@example.com', status: 'active' }]
  vi.stubEnv('SENDGRID_WEBHOOK_VERIFICATION_KEY', publicKey.export({ type: 'spki', format: 'der' }).toString('base64'))
})
afterEach(() => vi.unstubAllEnvs())

describe('SendGrid webhook signature', () => {
  it('accepts a correctly signed event', async () => {
    expect((await send(body, header(sign('1', body), '1'))).status).toBe(200)
    expect(status()).toBe('unsubscribed')
  })
  it('rejects unsigned and tampered events without touching data', async () => {
    expect((await send(body, {})).status).toBe(401)
    expect((await send(body.replace('a@', 'b@'), header(sign('1', body), '1'))).status).toBe(401)
    expect(status()).toBe('active')
  })
})
