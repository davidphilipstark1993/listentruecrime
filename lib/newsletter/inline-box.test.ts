import { describe, expect, it } from 'vitest'
import { getAllPosts } from '@/lib/blog'
import { INLINE_BOX_TAG, insertInlineBox } from './inline-box'

const para = 'word '.repeat(60).trim()
const at = (mdx: string) => insertInlineBox(mdx).split('\n').indexOf(INLINE_BOX_TAG)

describe('insertInlineBox', () => {
  it('goes before the heading nearest to a third of the way through', () => {
    const mdx = ['## A', para, '## B', para, '## C', para, '## D', para, '## E', para, '## F', para].join('\n')
    const lines = insertInlineBox(mdx).split('\n')
    expect(lines[at(mdx) + 2]).toBe('## C')
  })
  it('never splits a heading from its first sub-heading, or goes before the first section', () => {
    expect(insertInlineBox(`${para}\n\n## A\n\n### A1\n\n${para}`)).not.toContain(INLINE_BOX_TAG)
  })
  it('ignores headings inside components and code', () => {
    const mdx = `## A\n\n${para}\n\n<Callout\n  type="info"\n>\n## Inside\n</Callout>\n\n\`\`\`\n## Code\n\`\`\`\n\n${para}\n\n## B\n\n${para}`
    const lines = insertInlineBox(mdx).split('\n')
    expect(lines[at(mdx) + 2]).toBe('## B')
  })
})

describe('every published post', () => {
  const posts = getAllPosts()
  it('gets exactly one box, in the first two thirds, with the article text unchanged', () => {
    for (const { slug, content } of posts) {
      const out = insertInlineBox(content)
      expect(out.split(INLINE_BOX_TAG).length, slug).toBe(2)
      expect(out.replace(`${INLINE_BOX_TAG}\n\n`, ''), slug).toBe(content)
      const position = out.indexOf(INLINE_BOX_TAG) / out.length
      expect(position, slug).toBeGreaterThan(0.1)
      expect(position, slug).toBeLessThan(0.6)
    }
  })
  it('state cases guides all carry their own pitch', () => {
    const guides = posts.filter(p => /^best-.+-true-crime-cases$/.test(p.slug))
    expect(guides.length).toBeGreaterThanOrEqual(9)
    for (const g of guides) {
      expect(g.newsletterPitch?.headline, g.slug).toMatch(/^More [A-Z][A-Za-z ]+ cases, and what to listen to next$/)
      expect(g.newsletterPitch?.button, g.slug).toBe("Get this Sunday's five")
    }
  })
  it('no post sends people to the newsletter archive to sign up', () => {
    expect(posts.filter(p => p.content.includes('](/newsletter)')).map(p => p.slug)).toEqual([])
  })
})

describe('insertInlineBox with another card', () => {
  const para = 'Lorem ipsum dolor sit amet. '.repeat(20)
  const mdx = ['Intro ' + para, '## One', para, '## Two', para, '## Three', para, '## Four', para, '## Five', para].join('\n\n')

  it('places a second card later in the article, never straight after the first', () => {
    const once = insertInlineBox(mdx)
    const twice = insertInlineBox(once, { target: 0.6, tag: '<AudibleInline />' })
    const lines = twice.split('\n')
    const n = lines.indexOf(INLINE_BOX_TAG)
    const a = lines.indexOf('<AudibleInline />')
    expect(n).toBeGreaterThan(-1)
    expect(a).toBeGreaterThan(n)
    expect(lines.slice(n + 1, a).some(l => l.startsWith('## '))).toBe(true)
    expect(lines[a + 2]).toMatch(/^## /)
  })

  it('leaves a post with no suitable heading unchanged', () => {
    expect(insertInlineBox(para, { tag: '<AudibleInline />' })).toBe(para)
  })
})
