import { describe, it, expect } from 'vitest'
import { renderNewsletterHtml, renderNewsletterPlainText, type NewsletterRenderInput } from './render'

const item = (position: number) => ({
  position, title: `Pod ${position}`, slug: null, artworkUrl: null, hosts: null, format: null, episodeCount: null,
  score: null, blurb: `Blurb ${position}`, appleUrl: null, spotifyUrl: null, websiteUrl: null, listenUrl: null,
})
const base = (): NewsletterRenderInput => ({ title: 'Issue', items: [1, 2, 3, 4, 5].map(item) })

describe('newsletter sections', () => {
  it('renders editor\'s note, body, podcasts, conclusion in that order', () => {
    const html = renderNewsletterHtml({ ...base(), editorsNote: 'NOTE_TEXT', body: 'BODY_TEXT', conclusion: 'CONCLUSION_TEXT' })
    const at = (s: string) => html.indexOf(s)
    expect(at('NOTE_TEXT')).toBeGreaterThan(0)
    expect(at('NOTE_TEXT')).toBeLessThan(at('BODY_TEXT'))
    expect(at('BODY_TEXT')).toBeLessThan(at('Pod 1'))
    expect(at('Pod 5')).toBeLessThan(at('CONCLUSION_TEXT'))
    expect(at('CONCLUSION_TEXT')).toBeLessThan(at('Unsubscribe'))
  })

  it('leaves empty sections out entirely', () => {
    const html = renderNewsletterHtml({ ...base(), editorsNote: '  ', body: null, conclusion: '' })
    expect(html).not.toContain("Editor's note")
    expect(html).not.toContain('Wrapping up')
  })

  it('falls back to the legacy intro when there is no body', () => {
    expect(renderNewsletterHtml({ ...base(), intro: 'LEGACY_INTRO' })).toContain('LEGACY_INTRO')
    expect(renderNewsletterHtml({ ...base(), intro: 'LEGACY_INTRO', body: 'NEW_BODY' })).not.toContain('LEGACY_INTRO')
  })

  it('escapes HTML and turns blank lines into paragraphs', () => {
    const html = renderNewsletterHtml({ ...base(), body: 'One <b>x</b>\n\nTwo\nline' })
    expect(html).toContain('One &lt;b&gt;x&lt;/b&gt;')
    expect(html).not.toContain('<b>x</b>')
    expect(html).toContain('Two<br />line')
    expect((html.match(/<p style="color:#e5e5e5;font-size:15px/g) ?? []).length).toBe(2)
  })

  it('includes the sections in the plain-text version in order', () => {
    const text = renderNewsletterPlainText({ ...base(), editorsNote: 'NOTE', body: 'BODY', conclusion: 'CONC' })
    expect(text.indexOf('NOTE')).toBeLessThan(text.indexOf('BODY'))
    expect(text.indexOf('BODY')).toBeLessThan(text.indexOf('1. Pod 1'))
    expect(text.indexOf('5. Pod 5')).toBeLessThan(text.indexOf('CONC'))
  })
})

describe('From the bookshop section', () => {
  it('appears by default, Ad-labelled, linking only to LTC pages', () => {
    const html = renderNewsletterHtml(base())
    expect(html).toContain('Ad · From the bookshop')
    expect(html).toContain('As an Amazon Associate, ListenTrueCrime earns from qualifying purchases.')
    expect(html).toMatch(/href="https:\/\/www\.listentruecrime\.com\/bookshop\/games"/)
    expect(html).not.toMatch(/href="[^"]*amazon\./)
    expect(html.indexOf('From the bookshop')).toBeLessThan(html.indexOf('Unsubscribe'))
  })

  it('appears in the plain-text version with LTC URLs only', () => {
    const text = renderNewsletterPlainText(base())
    expect(text).toContain('FROM THE BOOKSHOP (Ad)')
    expect(text).toContain('https://www.listentruecrime.com/bookshop/listening')
    expect(text).not.toMatch(/amazon\.(co\.uk|com)/)
  })

  it('can be left out of an issue', () => {
    expect(renderNewsletterHtml({ ...base(), bookshop: false })).not.toContain('From the bookshop')
    expect(renderNewsletterPlainText({ ...base(), bookshop: false })).not.toContain('FROM THE BOOKSHOP')
  })

  it('drops any pick that is not a site-relative LTC path', () => {
    const html = renderNewsletterHtml({
      ...base(),
      bookshopPicks: [
        { title: 'Direct Amazon link', description: 'Must never render', path: 'https://www.amazon.co.uk/dp/B000000000?tag=x-21' },
        { title: 'Protocol-relative', description: 'Must never render', path: '//www.amazon.co.uk/dp/B000000000' },
        { title: 'Bookshop shelf', description: 'Fine', path: '/bookshop/books' },
      ],
    })
    expect(html).not.toContain('Direct Amazon link')
    expect(html).not.toContain('Protocol-relative')
    expect(html).not.toMatch(/href="[^"]*amazon\./)
    expect(html).toContain('Bookshop shelf')
  })
})
