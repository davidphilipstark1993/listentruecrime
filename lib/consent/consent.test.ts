import fs from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'
import { CONSENT_MAX_AGE_MS, CONSENT_VERSION, consentFromTcf, consentRequired, parseStoredConsent, resolveConsent } from './config'

describe('consentRequired', () => {
  it('covers the UK, EEA and Switzerland', () => {
    for (const c of ['GB', 'IE', 'DE', 'FR', 'NO', 'IS', 'LI', 'CH', 'gb']) expect(consentRequired(c), c).toBe(true)
  })
  it('treats an unknown location as needing consent', () => {
    for (const c of [null, undefined, '', 'XX', 'T1']) expect(consentRequired(c)).toBe(true)
  })
  it('does not prompt elsewhere', () => expect(consentRequired('US')).toBe(false))
})

describe('resolveConsent', () => {
  it('runs nothing before a choice where consent is needed', () =>
    expect(resolveConsent(null, true, false)).toEqual({ analytics: false, ads: false }))
  it('honours a refusal anywhere', () =>
    expect(resolveConsent({ analytics: false, ads: false }, false, false)).toEqual({ analytics: false, ads: false }))
  it('treats a browser opt-out signal as no analytics', () =>
    expect(resolveConsent(null, false, true).analytics).toBe(false))
})

describe('parseStoredConsent', () => {
  const now = 1_800_000_000_000
  const ok = { analytics: true, ads: false, v: CONSENT_VERSION, at: now - 1000 }
  it('reads a valid record', () => expect(parseStoredConsent(JSON.stringify(ok), now)).toEqual(ok))
  it('asks again after expiry, a version change or damage', () => {
    expect(parseStoredConsent(JSON.stringify({ ...ok, at: now - CONSENT_MAX_AGE_MS - 1 }), now)).toBeNull()
    expect(parseStoredConsent(JSON.stringify({ ...ok, v: 0 }), now)).toBeNull()
    expect(parseStoredConsent('{', now)).toBeNull()
  })
})

it('nothing sends analytics except through the consent-aware helper', () => {
  const root = path.resolve(__dirname, '../..')
  const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => {
    const f = path.join(d, e.name)
    return e.isDirectory() ? walk(f) : /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [f] : []
  })
  const users = ['app', 'components', 'lib'].flatMap(d => walk(path.join(root, d)))
    .filter(f => fs.readFileSync(f, 'utf8').includes('@next/third-parties/google'))
    .map(f => path.relative(root, f)).sort()
  expect(users).toEqual(['components/consent/consent-manager.tsx', 'lib/consent/client.ts'])
})

describe('consentFromTcf', () => {
  const all = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [String(i + 1), true]))
  it('waits for an answer', () => {
    expect(consentFromTcf({ gdprApplies: true, eventStatus: 'cmpuishown' }, false)).toBeNull()
    expect(consentFromTcf({ gdprApplies: true }, false)).toBeNull()
  })
  it('grants everything on full consent', () =>
    expect(consentFromTcf({ gdprApplies: true, eventStatus: 'useractioncomplete', purpose: { consents: all }, vendor: { consents: { 755: true } } }, false))
      .toEqual({ ads: true, personal: true, analytics: true }))
  it('denies everything on refusal', () =>
    expect(consentFromTcf({ gdprApplies: true, eventStatus: 'useractioncomplete', purpose: { consents: {} }, vendor: { consents: {} } }, false))
      .toEqual({ ads: false, personal: false, analytics: false }))
  it('needs Google as a vendor for ads', () =>
    expect(consentFromTcf({ gdprApplies: true, eventStatus: 'tcloaded', purpose: { consents: all }, vendor: { consents: {} } }, false)?.ads).toBe(false))
  it('keeps ads non-personalised without profile purposes', () => {
    const c = consentFromTcf({ gdprApplies: true, eventStatus: 'tcloaded', purpose: { consents: { 1: true, 8: true, 9: true } }, vendor: { consents: { 755: true } } }, false)
    expect(c).toEqual({ ads: true, personal: false, analytics: true })
  })
  it('outside the GDPR, respects opt-out signals', () => {
    expect(consentFromTcf({ gdprApplies: false }, false)).toEqual({ ads: true, personal: true, analytics: true })
    expect(consentFromTcf({ gdprApplies: false }, true)).toEqual({ ads: true, personal: false, analytics: false })
  })
})
