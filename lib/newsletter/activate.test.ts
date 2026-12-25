import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeDb } from '@/lib/shop/test-utils/fake-supabase'

// The real activation and email code, with only HTTP faked.

const EMAIL = 'bob@example.com'
const KEYS = ['NEWSLETTER_PROVIDER', 'SENDGRID_API_KEY', 'RESEND_API_KEY', 'SENDGRID_UNSUBSCRIBE_GROUP_ID', 'SENDGRID_LIST_ID', 'NEXT_PUBLIC_SHOP_ENABLED'] as const
const ENV = {
  sendgrid: { NEWSLETTER_PROVIDER: 'sendgrid', SENDGRID_API_KEY: 'SG.x', SENDGRID_UNSUBSCRIBE_GROUP_ID: '42' },
  'sendgrid + resend key': { NEWSLETTER_PROVIDER: 'sendgrid', SENDGRID_API_KEY: 'SG.x', RESEND_API_KEY: 're_x' },
  'sendgrid, key missing': { NEWSLETTER_PROVIDER: 'sendgrid', RESEND_API_KEY: 're_x' },
  resend: { RESEND_API_KEY: 're_x' },
  'sendgrid key, no provider': { SENDGRID_API_KEY: 'SG.x' },
} as const

let calls: { url: string; method: string; body: any }[]
let respond: (url: string, method: string, body: any) => Response | undefined
let db: ReturnType<typeof createFakeDb>

beforeEach(() => {
  for (const k of KEYS) vi.stubEnv(k, '')
  delete process.env.NEWSLETTER_PROVIDER
  calls = []
  respond = () => undefined
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    const call = { url: String(url), method: init.method ?? 'GET', body: init.body ? JSON.parse(String(init.body)) : undefined }
    calls.push(call)
    const custom = respond(call.url, call.method, call.body)
    if (custom) return custom
    if (call.url.endsWith('/field_definitions')) return Response.json(call.method === 'GET' ? { custom_fields: [{ id: 'f1', name: 'ltc_source' }] } : { id: 'f2', name: call.body.name })
    return Response.json({ job_id: 'job' })
  }))
  vi.spyOn(console, 'error').mockImplementation(() => {})
  db = createFakeDb()
  db.tables.podcasts = [
    { slug: 'unrated', title: 'Unrated Show', is_published: true, binge_factor: null },
    { slug: 'in-the-dark', title: 'In the Dark', is_published: true, binge_factor: 10, best_episode_to_start: 'Season 2, Episode 1' },
    { slug: 'serial', title: 'Serial', is_published: true, binge_factor: 10, best_episode_to_start: 'S1 Ep1 — The Alibi' },
  ]
})
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

async function activate(env: Record<string, string>, sub: Record<string, unknown>) {
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v)
  db.tables.newsletter_subscribers = [{ id: 's', email: EMAIL, status: 'active', referral_code: 'ABCDEF', welcome_sent: false, sendgrid_synced: false, ...sub }]
  vi.resetModules() // the custom field cache lives for the process
  const { activateSubscriber } = await import('./activate')
  await activateSubscriber(db.client as any, EMAIL, 'Bob')
  return calls.filter(c => /mail\/send|resend\.com\/emails/.test(c.url)).map(c => ({ via: c.url.includes('resend') ? 'resend' : 'sendgrid', ...c.body }))
}

describe('the promised Top 10 is sent on every provider branch', () => {
  for (const [name, env] of Object.entries(ENV)) {
    for (const source of ['exit_intent', 'lead_magnet', 'best_page_lead_magnet', 'category_lead_cold-cases', 'browse_bottom']) {
      it(`${name}: ${source}`, async () => {
        const mails = await activate(env, { source })
        expect(mails.map(m => m.subject)).toEqual(['Your Top 10 True Crime Podcasts 🎧']) // one email, not two
      })
    }
  }

  it('is also sent to someone who asked for it after first signing up elsewhere', async () => {
    const [mail] = await activate(ENV.sendgrid, { source: 'footer', source_detail: 'top10_requested' })
    expect(mail.subject).toContain('Top 10')
  })

  it('uses our ranked list in order, with where to start, and no unrated filler or Amazon links', async () => {
    const [mail] = await activate(ENV.sendgrid, { source: 'exit_intent' })
    const html: string = mail.content[0].value
    expect(html.indexOf('/podcasts/serial')).toBeGreaterThan(0)
    expect(html.indexOf('/podcasts/serial')).toBeLessThan(html.indexOf('/podcasts/in-the-dark'))
    expect(html).toContain('S1 Ep1 — The Alibi')
    expect(html).not.toContain('Unrated Show')
    expect(html).not.toMatch(/amazon|amzn/i)
    expect(mail.asm).toEqual({ group_id: 42 })
    expect(html).toContain('%asm_group_unsubscribe_raw_url%')
    expect(db.tables.newsletter_subscribers[0].welcome_sent).toBe(true)
  })

  it('falls back to the welcome email if the Top 10 cannot be sent', async () => {
    db.tables.podcasts = []
    const mails = await activate(ENV.sendgrid, { source: 'exit_intent' })
    expect(mails.map(m => m.subject)).toEqual([expect.stringContaining("You're on the list")])
  })
})

describe('everyone else gets what they got before', () => {
  it('the welcome email on SendGrid', async () => {
    const mails = await activate(ENV.sendgrid, { source: 'footer' })
    expect(mails.map(m => [m.via, m.subject])).toEqual([['sendgrid', expect.stringContaining("You're on the list")]])
  })
  it('the Top 10 on Resend', async () => {
    const mails = await activate(ENV.resend, { source: 'footer' })
    expect(mails.map(m => [m.via, m.subject])).toEqual([['resend', expect.stringContaining('Top 10')]])
  })
})

describe('SendGrid contact sync', () => {
  const puts = () => calls.filter(c => c.method === 'PUT')

  it('passes source and utm_source as custom fields by ID, creating a missing field', async () => {
    await activate(ENV.sendgrid, { source: 'bookshop', utm_source: 'instagram' })
    expect(puts()).toHaveLength(1)
    expect(puts()[0].body.contacts).toEqual([{ email: EMAIL, first_name: 'Bob', custom_fields: { f1: 'bookshop', f2: 'instagram' } }])
    expect(calls.filter(c => c.method === 'POST' && c.url.endsWith('/field_definitions')).map(c => c.body)).toEqual([{ name: 'ltc_utm_source', field_type: 'Text' }])
  })
  it('still adds the contact when custom fields are unavailable or rejected', async () => {
    respond = url => (url.endsWith('/field_definitions') ? new Response('no', { status: 403 }) : undefined)
    await activate(ENV.sendgrid, { source: 'bookshop' })
    expect(puts().map(c => c.body.contacts[0].custom_fields)).toEqual([undefined])

    calls = []
    respond = (_u, method, body) => (method === 'PUT' && body.contacts[0].custom_fields ? new Response('bad field', { status: 400 }) : undefined)
    await activate(ENV.sendgrid, { source: 'bookshop' })
    expect(puts()).toHaveLength(2)
    expect(db.tables.newsletter_subscribers[0].sendgrid_synced).toBe(true)
  })
})
