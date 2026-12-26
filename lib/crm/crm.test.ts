import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeDb } from '@/lib/shop/test-utils/fake-supabase'

const mail = vi.hoisted(() => ({ sendEmail: vi.fn(async () => true) }))
vi.mock('@/lib/email/promotion-enquiry', () => mail)
import { addActivity, createProspect, emailProspect, patchProspect } from './actions'
import { DAILY_EMAIL_LIMIT, optOut, prospectFromEnquiry } from './prospects'

const ID = '11111111-1111-4111-8111-111111111111'
const TOKEN = 'c'.repeat(48)
const email = { subject: 'Promote your show', body: 'A message long enough to be a real one.' }
let db: any
beforeEach(() => {
  vi.clearAllMocks()
  mail.sendEmail.mockResolvedValue(true)
  db = createFakeDb()
  db.tables.sales_prospects = [{ id: ID, name: 'Show', contact_email: 'host@example.com', contact_source: 'Their website', contact_basis: 'corporate_address', contact_basis_note: 'Example Ltd, 01234567', stage: 'qualified', enquiry_id: null, unsubscribe_token: TOKEN }]
})
const p = () => db.tables.sales_prospects[0]
const send = () => emailProspect(db.client, ID, email, 'test')

describe('sales email rules', () => {
  it('sends one labelled email with an opt-out, logs it and sets a follow-up', async () => {
    expect((await send()).status).toBe(200)
    const m = (mail.sendEmail.mock.calls[0] as any[])[0]
    expect(m.to).toEqual(['host@example.com'])
    expect(m.text).toContain(`/email-opt-out/${TOKEN}`)
    expect(m.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click')
    expect(p().stage).toBe('contacted')
    expect(db.tables.sales_activities.filter((a: any) => a.type === 'email_sent')).toHaveLength(1)
  })
  it.each([
    ['no lawful basis', () => { p().contact_basis = 'not_assessed' }],
    ['a basis with no reason', () => { p().contact_basis_note = '' }],
    ['no address', () => { p().contact_email = null }],
    ['a lost prospect', () => { p().stage = 'lost' }],
    ['an opted-out address', () => { db.tables.contact_suppressions = [{ email: 'host@example.com', reason: 'opted_out' }] }],
    ['the daily limit', () => { db.tables.sales_activities = Array.from({ length: DAILY_EMAIL_LIMIT }, (_, i) => ({ id: `x${i}`, prospect_id: 'other', type: 'email_sent', created_at: new Date().toISOString() })) }],
    ['a second email too soon', () => { db.tables.sales_activities = [{ id: 'x', prospect_id: ID, type: 'email_sent', created_at: new Date(Date.now() - 86_400_000).toISOString() }] }],
    ['three unanswered emails', () => { db.tables.sales_activities = [10, 20, 30].map(d => ({ id: `x${d}`, prospect_id: ID, type: 'email_sent', created_at: new Date(Date.now() - d * 86_400_000).toISOString() })) }],
  ])('refuses %s', async (_n, arrange) => {
    arrange()
    expect((await send()).status).toBe(409)
    expect(mail.sendEmail).not.toHaveBeenCalled()
  })
  it('opting out is permanent, repeatable and needs the right link', async () => {
    expect(await optOut(db.client, 'd'.repeat(48))).toBe(false)
    expect(await optOut(db.client, TOKEN)).toBe(true)
    expect(await optOut(db.client, TOKEN)).toBe(true)
    expect(db.tables.contact_suppressions).toHaveLength(1)
    expect((await send()).status).toBe(409)
  })
  it('does not count an email the provider refused', async () => {
    mail.sendEmail.mockResolvedValue(false)
    expect((await send()).status).toBe(409)
    expect(db.tables.sales_activities.some((a: any) => a.type === 'email_sent')).toBe(false)
  })
})

describe('prospect records', () => {
  it('needs a source, and a reason with any lawful basis', async () => {
    expect((await createProspect(db.client, { name: 'X' }, 't')).status).toBe(400)
    expect((await createProspect(db.client, { name: 'X', contact_source: 'Site', contact_basis: 'consent' }, 't')).status).toBe(400)
    expect((await createProspect(db.client, { name: 'X', contact_source: 'Site' }, 't')).status).toBe(201)
    expect(db.tables.sales_prospects[1]).toMatchObject({ contact_basis: 'not_assessed', stage: 'new' })
  })
  it('a small change leaves everything else alone', async () => {
    const before = { ...p() }
    expect((await patchProspect(db.client, ID, { notes: 'Hi' }, 't')).status).toBe(200)
    expect(p()).toEqual({ ...before, notes: 'Hi' })
    expect((await patchProspect(db.client, ID, { unsubscribe_token: 'x' }, 't')).status).toBe(400)
  })
  it('a logged reply moves the stage on', async () => {
    p().stage = 'contacted'
    await addActivity(db.client, ID, { type: 'email_received', summary: 'Interested' }, 't')
    expect(p().stage).toBe('replied')
  })
  it('links a website enquiry to someone we were already talking to', async () => {
    await prospectFromEnquiry(db.client, { id: 'e1', name: 'Host', email: 'HOST@example.com', podcast_name: 'Show', package_interest: 'featured' })
    expect(db.tables.sales_prospects).toHaveLength(1)
    expect(p()).toMatchObject({ enquiry_id: 'e1', stage: 'replied', contact_basis: 'inbound_enquiry', estimated_value_pence: 4900 })
    await prospectFromEnquiry(db.client, { id: 'e2', name: 'New', email: 'n@example.com', podcast_name: 'New Show', package_interest: 'site_sponsor' })
    await prospectFromEnquiry(db.client, { id: 'e3', name: 'Free', email: 'f@example.com', podcast_name: 'Free Show', package_interest: 'free_listing' })
    expect(db.tables.sales_prospects.map((x: any) => x.enquiry_id)).toEqual(['e1', 'e2'])
  })
})
