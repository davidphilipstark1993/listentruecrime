import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { createFakeDb } from '@/lib/shop/test-utils/fake-supabase'

const db = vi.hoisted(() => ({ current: null as any }))
const guard = vi.hoisted(() => vi.fn(async () => {}))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => db.current.client }))
vi.mock('@/lib/supabase/admin-auth', () => ({ requireAdminPage: guard }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }), notFound: () => { throw new Error('NOT_FOUND') } }))

import RevenuePage from './page'
import CrmPage from '../crm/page'
import ProspectPage from '../crm/[id]/page'
import OperationsPage from '../operations/page'

const PROSPECT = '11111111-1111-4111-8111-111111111111'
const html = async (page: Promise<any>) => renderToStaticMarkup(await page)
const t = () => db.current.tables

beforeEach(() => {
  vi.clearAllMocks()
  db.current = createFakeDb()
  t().sales_prospects = [{
    id: PROSPECT, name: 'Night Files', stage: 'proposal', estimated_value_pence: 4900, contact_basis: 'not_assessed', contact_basis_note: null, contact_email: 'sam@example.com',
    contact_name: 'Sam', contact_source: 'Website', business_type: 'podcast', proposed_package: 'featured', next_follow_up_on: '2026-12-01', unsubscribe_token: 'secret-token', updated_at: 'x',
  }]
})

describe('admin pages', () => {
  it('each checks for an admin before reading anything', async () => {
    guard.mockRejectedValue(new Error('NOT_ADMIN'))
    for (const page of [() => RevenuePage(), () => CrmPage({ searchParams: {} }), () => ProspectPage({ params: { id: PROSPECT } }), () => OperationsPage()]) await expect(page()).rejects.toThrow('NOT_ADMIN')
    guard.mockResolvedValue(undefined)
  })
  it('revenue: with nothing sold it shows zero, the milestones and what is unavailable', async () => {
    const out = await html(RevenuePage())
    expect(out).toContain('£0')
    expect(out).toContain('£294')
    expect(out).toContain('£839')
    expect(out).toContain('Not available')
    expect(out).toContain('1 open, £49')
  })
  it('CRM: lists open prospects and refuses email without a lawful basis', async () => {
    expect(await html(CrmPage({ searchParams: {} }))).toContain('Night Files')
    expect(await html(CrmPage({ searchParams: { stage: 'won' } }))).toContain('Nobody at this stage')
    const out = await html(ProspectPage({ params: { id: PROSPECT } }))
    expect(out).toContain('Can’t email yet')
    expect(out).not.toContain('Send email')
    expect(out).not.toContain('secret-token')
  })
  it('operations: never shows a token or its hash', async () => {
    t().ops_tokens = [{ id: 'a', name: 'Grok', scopes: ['reports:read'], token_hash: 'HASH', expires_at: '2099-01-01T00:00:00Z', last_used_at: null, revoked_at: null }]
    const out = await html(OperationsPage())
    expect(out).toContain('Grok')
    expect(out).toContain('Revoke')
    expect(out).not.toContain('HASH')
  })
})
