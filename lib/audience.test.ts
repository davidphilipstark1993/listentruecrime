import { readFileSync } from 'fs'
import { describe, expect, it } from 'vitest'
import { audienceStats, openRateOf, pageviewsOf, SEARCH_SNAPSHOT } from './audience'

describe('published audience figures', () => {
  it('averages opens over delivered emails for the newest four issues', () => {
    const issue = (date: string, delivered: number, unique_opens: number) => [{ date, metric: 'delivered', value: delivered }, { date, metric: 'unique_opens', value: unique_opens }]
    const rows = [...issue('2026-11-22', 187, 187), ...issue('2026-11-29', 187, 78), ...issue('2026-12-06', 188, 87), ...issue('2026-12-13', 188, 80), ...issue('2026-12-20', 190, 80)]
    expect(openRateOf(rows)).toEqual({ percent: 43, issues: 4, from: '2026-11-29', to: '2026-12-20' })
    expect(openRateOf([])).toBeNull()
    expect(openRateOf([{ date: '2026-12-20', metric: 'unique_opens', value: 80 }])).toBeNull()
  })
  it('counts full days only', () => {
    const rows = [{ date: '2026-12-18', value: 33 }, { date: '2026-12-19', value: 157 }, { date: '2026-12-20', value: 433 }, { date: '2026-12-21', value: 5 }]
    expect(pageviewsOf(rows, '2026-12-18', '2026-12-21')).toEqual({ total: 590, days: 2, from: '2026-12-19', to: '2026-12-20' })
    expect(pageviewsOf(rows, '2026-12-18', '2026-12-19')).toBeNull()
    expect(pageviewsOf([], null, '2026-12-21')).toBeNull()
    expect(pageviewsOf([], '2026-01-01', '2026-12-21')?.days).toBe(28)
  })
  it('leaves out anything it could not read, and sources everything it shows', () => {
    const stats = audienceStats({ asOf: '2026-12-26', podcasts: null, subscribers: null, openRate: null, pageviews: null })
    expect(stats).toHaveLength(2)
    expect(stats.every(s => /202\d/.test(s.source))).toBe(true)
    expect(SEARCH_SNAPSHOT.topCountries.reduce((n, c) => n + c.clicks, 0)).toBeLessThanOrEqual(SEARCH_SNAPSHOT.clicks)
  })
  it('no page repeats the old unsupported claims', () => {
    for (const f of ['app/promote-your-podcast/page.tsx', 'app/media-kit/page.tsx', 'components/promotion/promote-podcast-banner.tsx', 'components/newsletter/newsletter-box.tsx']) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/4,300|51\.6|58% US|200\+/)
    }
  })
})
