import { afterEach, describe, expect, it, vi } from 'vitest'

const pageMayLoadAds = vi.fn(async (_path: string, _hash: string) => true)
vi.mock('./queries', () => ({ pageMayLoadAds: (p: string, h: string) => pageMayLoadAds(p, h) }))

import { insertInlineBox } from '@/lib/newsletter/inline-box'
import { inContentSlots, slotId } from './units'

afterEach(() => { vi.unstubAllEnvs(); pageMayLoadAds.mockClear() })

describe('inContentSlots', () => {
  it('accepts only numeric slot IDs', () => {
    expect(slotId(' "1234567890" ')).toBe('1234567890')
    for (const v of [undefined, '', 'top', '123" onload="x']) expect(slotId(v)).toBeNull()
  })
  it('shows nothing, and asks nothing, without slot IDs', async () => {
    vi.stubEnv('NEXT_PUBLIC_ADSENSE_SLOT_TOP', '')
    vi.stubEnv('NEXT_PUBLIC_ADSENSE_SLOT_MID', '')
    expect(await inContentSlots('/blog/x', 't')).toEqual({ top: null, mid: null })
    expect(pageMayLoadAds).not.toHaveBeenCalled()
  })
  it('shows units only on eligible pages', async () => {
    vi.stubEnv('NEXT_PUBLIC_ADSENSE_SLOT_TOP', '1111111111')
    vi.stubEnv('NEXT_PUBLIC_ADSENSE_SLOT_MID', '2222222222')
    expect(await inContentSlots('/blog/x', 't')).toEqual({ top: '1111111111', mid: '2222222222' })
    pageMayLoadAds.mockResolvedValueOnce(false)
    expect(await inContentSlots('/blog/x', 't')).toEqual({ top: null, mid: null })
  })
})

it('places the units after the opening section and about halfway', () => {
  const section = (n: number) => `## Section ${n}\n\n${'Words here. '.repeat(40)}\n`
  const mdx = `Intro.\n\n${[1, 2, 3, 4, 5, 6].map(section).join('\n')}`
  const top = insertInlineBox(mdx, { target: 0, tag: '<AdTopInline />' })
  const both = insertInlineBox(top, { target: 0.5, tag: '<AdMidInline />' })
  expect(both).toMatch(/<AdTopInline \/>\n\n## Section 2/)
  expect(both).toMatch(/<AdMidInline \/>\n\n## Section 4/)
})
