import { describe, expect, it } from 'vitest'
import { feedIsCut, feedStats, overlap, toMinutes } from './compute'
import { publishingStatus, quickFacts, specificStart, specificVerdict } from './display'

describe('toMinutes', () => {
  it('reads the three duration styles', () => {
    expect([toMinutes('1:02:03'), toMinutes('45:10'), toMinutes('2700')]).toEqual([62, 45, 45])
  })
  it('rejects junk', () => expect([toMinutes(''), toMinutes('abc'), toMinutes('0')]).toEqual([null, null, null]))
})

describe('feedStats', () => {
  const ep = (n: number) => ({ title: `Episode ${n}`, isoDate: new Date(Date.UTC(2026, 0, 1 + n * 7)).toISOString(), itunes: { duration: `${30 + n}:00` } })
  it('ignores trailers and future items', () => {
    const s = feedStats([{ title: 'Trailer', isoDate: '2025-12-01' }, ep(1), ep(2), { ...ep(1), title: 'Later', isoDate: '2030-01-01' }], '2026-03-01')
    expect(s.episode_count).toBe(2)
    expect(s.first_episode_title).toBe('Episode 1')
  })
  it('gives no total for a paywalled feed', () =>
    expect(feedStats([ep(1), ep(2)], '2026-03-01', 'Audible Original').episode_count).toBeNull())
  it('never names a first episode when the feed looks cut off', () =>
    expect(feedStats(Array.from({ length: 100 }, (_, i) => ep(i)), '2030-01-01').first_episode_on).toBeNull())
})

describe('overlap', () => {
  const blurb = 'a weekly show that looks at one unsolved case in careful detail with the people who were there'
  it('spots copied copy', () => expect(overlap(blurb, `Welcome! ${blurb}. Subscribe.`)).toBe(1))
  it('leaves our own wording alone', () =>
    expect(overlap('Two former detectives argue over old files and sometimes change each other\'s minds', blurb)).toBe(0))
})

describe('display', () => {
  const f = { latest_episode_on: '2026-12-10', checked_on: '2026-12-14', episodes_last_90: 13 } as any
  it('describes frequency from dates only', () => {
    expect(publishingStatus(f)).toBe('About weekly')
    expect(publishingStatus({ ...f, latest_episode_on: '2024-03-02' })).toBe('No new episodes since March 2024')
  })
  it('hides bulk-filled values', () => {
    const p = { host_style: 'Solo host', factual_style: 'Journalistic; measured', format_type: 'Serialized', episode_count: null } as any
    expect(quickFacts(p, null, 'Ireland').map(i => i.label)).toEqual(['Format', 'Country'])
  })
  it('keeps only verdicts and starting points that say something', () => {
    expect(specificVerdict('Must listen')).toBeNull()
    expect(specificVerdict('Good if US true crime interests you')).toBeNull()
    expect(specificVerdict('Good if you want Northern Irish true crime')).toBeTruthy()
    expect(specificStart('Season 1, Episode 1')).toBeNull()
    expect(specificStart('Murder at the Stables — Episode 1')).toBeTruthy()
  })
})

import { listingIssues } from './quality'
describe('listingIssues', () => {
  const good = 'Josh Dean investigates the 2021 shooting of a senior police officer in Belize by a property developer from one of the most powerful families in the country, interviewing her, her friends, local journalists and residents as the case went through the courts over twelve episodes of around forty minutes each.'
  it('passes a specific, original description', () => expect(listingIssues({ description: good, short_description: 'Josh Dean on a police shooting in Belize.' })).toEqual([]))
  it('flags press copy, thin text and copying', () => {
    const issues = listingIssues({ description: 'NEW YORK (September 22, 2026) — premieres October 12 on Apple Podcasts.' }, 'premieres October 12')
    expect(issues.map(i => i.problem).join(' ')).toMatch(/40 words.*press release/)
    expect(listingIssues({ description: good }, `${good} Subscribe now.`).some(i => /Copies/.test(i.problem))).toBe(true)
  })
  it('flags invented listening', () =>
    expect(listingIssues({ description: `${good} We listened to every episode.` }).some(i => /listened/.test(i.problem))).toBe(true))
})

describe('feeds cut short', () => {
  const ep = (n: number) => ({ title: `Ep ${n}`, isoDate: `2026-01-${String((n % 28) + 1).padStart(2, '0')}` })
  it('treats a feed with far fewer items than Apple lists as cut', () => {
    expect(feedIsCut(20, 660)).toBe(true)
    expect(feedIsCut(100, 110)).toBe(false)
    expect(feedIsCut(20, null)).toBe(false)
  })
  it('does not claim a first episode for a cut feed', () =>
    expect(feedStats([ep(1), ep(2), ep(3)], '2030-01-01', '', 300).first_episode_on).toBeNull())
})
