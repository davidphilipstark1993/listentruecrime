import { describe, expect, it } from 'vitest'
import { PODCAST_GUIDES, guideText } from '.'
import { getAssessment } from '../assessments'

const entries = Object.entries(PODCAST_GUIDES)

describe('podcast guides', () => {
  it('has guides', () => expect(entries.length).toBeGreaterThan(50))

  it.each(entries)('%s is well formed', (slug, g) => {
    expect(g.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(g.about.length).toBeGreaterThan(0)
    for (const t of [...g.about, g.format, g.suits, g.start]) expect(t.trim().length).toBeGreaterThan(20)
    for (const c of g.compare ?? []) {
      expect(c.slug).not.toBe(slug)
      expect(c.slug).toMatch(/^[a-z0-9-]+$/)
    }
    // A guide and an assessment would compete for the same slot on the page.
    expect(getAssessment(slug)).toBeFalsy()
  })

  it('never claims listening', () => {
    for (const [, g] of entries) expect(guideText(g)).not.toMatch(/\b(we|I) (listened|heard|binged)\b/i)
  })

})
