import fs from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'

// Guards against inherited metadata. Anything page-specific in the root layout
// (canonical, og:url, titles) is silently inherited by every route that lacks
// its own, which is how 128 pages once declared og:url = the homepage.

const APP = path.resolve(__dirname, '../../app')

function pages(dir = APP): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const full = path.join(dir, e.name)
    if (e.isDirectory()) return ['admin', 'api'].includes(e.name) ? [] : pages(full)
    return e.name === 'page.tsx' ? [full] : []
  })
}

const read = (f: string) => fs.readFileSync(f, 'utf8')
const isNoindexOnly = (src: string) => /index:\s*false/.test(src)

describe('root layout metadata', () => {
  const src = read(path.join(APP, 'layout.tsx'))
  const meta = src.slice(src.indexOf('export const metadata'), src.indexOf('const websiteSchema'))

  it('sets no canonical', () => {
    expect(meta).not.toMatch(/alternates\s*:/)
  })

  it('sets no og:url and no openGraph/twitter title or description', () => {
    const social = meta.slice(meta.indexOf('  openGraph:'))
    expect(social).not.toMatch(/^\s*(url|title|description):/m)
    expect(social).not.toMatch(/twitter:.*(title|description|images)/)
  })
})

describe('every public route', () => {
  for (const file of pages()) {
    const route = path.relative(APP, path.dirname(file)) || '/'
    it(`/${route} declares its own canonical or is noindexed`, () => {
      const src = read(file)
      // bookshopMetadata() sets the canonical from its `path` argument.
      expect(/canonical/.test(src) || /bookshopMetadata\(/.test(src) || isNoindexOnly(src)).toBe(true)
    })
  }
})

describe('private areas stay out of the index', () => {
  for (const f of ['admin/layout.tsx', 'auth/login/page.tsx', 'auth/error/page.tsx', 'shop/basket/page.tsx', 'shop/checkout/success/page.tsx', 'newsletter/confirmed/page.tsx', 'ad-preview/page.tsx', 'rate/page.tsx', 'promote-your-podcast/contact/page.tsx']) {
    it(`${f} is noindexed`, () => {
      expect(isNoindexOnly(read(path.join(APP, f)))).toBe(true)
    })
  }
})
