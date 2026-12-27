import { describe, it, expect } from 'vitest'
import { linkifiedHtml, NEWSLETTER_FOOTER_MARKER, renderNewsletterHtml, renderNewsletterPlainText, type NewsletterRenderInput } from './render'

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
    expect((html.match(/<p class="ltc-copy"/g) ?? []).length).toBe(2)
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

describe('light, mobile-friendly layout', () => {
  const html = renderNewsletterHtml({ ...base(), body: 'Hello', items: [{ ...item(1), artworkUrl: 'https://img.example/a.jpg' }] })

  it('is fluid up to 600px, with a fixed-width table only for Outlook', () => {
    expect(html).toContain('style="width:100%;max-width:600px;')
    expect(html).not.toMatch(/<table width="600"/)
    expect(html).toContain('<!--[if mso]><table role="presentation" width="600"')
  })

  it('uses the light palette with readable sizes', () => {
    expect(html).toContain('background:#f4f4f5')
    expect(html).toContain('color:#18181b;font-size:16px;line-height:1.65')
    expect(html).not.toContain('#e5e5e5')
    expect(html).toContain('font-size:19px')
  })

  it('narrows the padding, enlarges the copy and stacks the artwork on phones', () => {
    expect(html).toContain('@media only screen and (max-width: 620px)')
    expect(html).toMatch(/\.ltc-px \{ padding-left:18px !important; padding-right:18px !important; \}/)
    expect(html).toMatch(/\.ltc-copy \{ font-size:17px !important; \}/)
    expect(html).toContain('<td class="ltc-art" width="80"')
  })

  it('marks the footer, after the content and before the unsubscribe link', () => {
    expect(html.indexOf(NEWSLETTER_FOOTER_MARKER)).toBeGreaterThan(html.indexOf('Pod 1'))
    expect(html.indexOf(NEWSLETTER_FOOTER_MARKER)).toBeLessThan(html.indexOf('%asm_group_unsubscribe_raw_url%'))
  })
})

describe('links in editor-written text', () => {
  const a = (href: string, label: string) => `<a href="${href}" style="color:#be123c;text-decoration:underline;">${label}</a>`

  it('turns Markdown links into anchors', () => {
    expect(linkifiedHtml('See [our guide](https://www.listentruecrime.com/blog/x) now'))
      .toBe(`See ${a('https://www.listentruecrime.com/blog/x', 'our guide')} now`)
  })

  it('links the label before a bracketed URL, as the issues are written', () => {
    const line = '- Paper Ghosts: The Texas Teen Murders [https://www.listentruecrime.com/podcasts/paper-ghosts]: M. William Phelps reopens the case.'
    expect(linkifiedHtml(line)).toBe(`- ${a('https://www.listentruecrime.com/podcasts/paper-ghosts', 'Paper Ghosts: The Texas Teen Murders')}: M. William Phelps reopens the case.`)
  })

  it('finds each label when several links share a line', () => {
    const line = 'companion podcasts to three of its documentaries, Devilsdorp [https://x.test/d], Stella Murders [https://x.test/s] and Rosemary\'s Hitlist [https://x.test/r]; and more'
    const out = linkifiedHtml(line)
    expect(out).toContain(`documentaries, ${a('https://x.test/d', 'Devilsdorp')}, ${a('https://x.test/s', 'Stella Murders')} and ${a('https://x.test/r', "Rosemary's Hitlist")}; and more`)
  })

  it('keeps a bracketed part of a title, but not an unclosed bracket before it', () => {
    expect(linkifiedHtml('Also, The Lost (RNZ) [https://x.test/l] and more')).toContain(a('https://x.test/l', 'The Lost (RNZ)'))
    expect(linkifiedHtml('Worth a listen (see Old Blood [https://x.test/o])')).toBe(`Worth a listen (${a('https://x.test/o', 'see Old Blood')})`)
  })

  it('never links Amazon, keeping only the label', () => {
    const out = linkifiedHtml('Buy [the book](https://www.amazon.co.uk/dp/B0?tag=x-21) or The Book [https://amzn.to/abc] today')
    expect(out).not.toMatch(/amazon|amzn/)
    expect(out).not.toContain('<a ')
    expect(out).toContain('the book')
    expect(out).toContain('The Book')
  })

  it('ignores non-web schemes and escapes everything', () => {
    const out = linkifiedHtml('[x](javascript:alert(1)) <b>y</b> "z" [https://x.test/?a=1&b="2"]')
    expect(out).not.toMatch(/href="javascript/)
    expect(out).not.toContain('<b>')
    expect(out).toContain('&lt;b&gt;y&lt;/b&gt;')
    expect(out).not.toMatch(/href="[^"]*"2/)
  })

  it('applies to the body and to podcast blurbs in the full email', () => {
    const html = renderNewsletterHtml({
      ...base(),
      body: '- Crimes NZ [https://www.listentruecrime.com/podcasts/crimes-nz]: RNZ revisits old cases.',
      items: [{ ...item(1), blurb: 'Pairs well with [Serial](https://www.listentruecrime.com/podcasts/serial).' }],
    })
    expect(html).toContain('>Crimes NZ</a>')
    expect(html).toContain('href="https://www.listentruecrime.com/podcasts/serial"')
  })
})
