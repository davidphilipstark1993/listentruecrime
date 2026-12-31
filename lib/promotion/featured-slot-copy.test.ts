import { describe, expect, it } from 'vitest'
import { featuredSlotPriceCopy } from './featured-slot-copy'

describe('featuredSlotPriceCopy', () => {
  it('highlights the £29 intro first month and keeps £49 as the standard rate', () => {
    const copy = featuredSlotPriceCopy(true)
    expect(copy).toContain('£29')
    expect(copy).toContain('£49 / month')
    expect(copy).toMatch(/first 3 places/)
  })

  it('quotes only the standard monthly rate when the intro offer has gone', () => {
    expect(featuredSlotPriceCopy(false)).toBe('Book a paid, clearly labelled feature for £49 / month.')
    expect(featuredSlotPriceCopy(false)).not.toContain('£29')
  })
})
