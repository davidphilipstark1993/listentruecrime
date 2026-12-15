import fs from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'
import { assessPage } from './classify'
import { ADSENSE_PUBLISHER_ID, GOOGLE_TAG_ID } from './config'
import { blogInput, countCommercialLinks, podcastInput } from './content'
import { adsAllowed, effectiveStatus } from './eligibility'
import { contentHash } from './hash'
import { isNeverAdsPath } from './routes'

const ROOT = path.resolve(__dirname, '../..')
const words = (n: number, w = 'evidence') => Array(n).fill(w).join(' ')

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const f = path.join(dir, e.name)
    return e.isDirectory() ? sources(f) : /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [f] : []
  })
}
const ALL = ['app', 'components', 'lib'].flatMap(d => sources(path.join(ROOT, d)))

describe('publisher ID', () => {
  it('ads.txt authorises the account the pages use', () => {
    expect(fs.readFileSync(path.join(ROOT, 'public/ads.txt'), 'utf8').trim())
      .toBe(`google.com, ${ADSENSE_PUBLISHER_ID}, DIRECT, ${GOOGLE_TAG_ID}`)
  })
  it('is written in exactly one source file', () => {
    expect(ALL.filter(f => /pub-\d{10,}/.test(fs.readFileSync(f, 'utf8'))).map(f => path.relative(ROOT, f)))
      .toEqual(['lib/adsense/config.ts'])
  })
})

describe('ad code can only enter through <AdCode>', () => {
  it('no other file loads adsbygoogle.js', () => {
    const loads = ALL.filter(f => /src=.*adsbygoogle\.js/.test(fs.readFileSync(f, 'utf8'))).map(f => path.relative(ROOT, f))
    expect(loads.filter(f => f !== 'components/adsense/ad-page-guard.tsx')).toEqual(['components/adsense/ad-code.tsx'])
  })
  it('no page on the never list, and no shared layout, renders it', () => {
    for (const f of ALL.filter(f => fs.readFileSync(f, 'utf8').includes('<AdCode path'))) {
      const rel = path.relative(path.join(ROOT, 'app'), f)
      expect(rel.endsWith('page.tsx'), rel).toBe(true)
      expect(isNeverAdsPath('/' + rel.replace(/\/?page\.tsx$/, '')), rel).toBe(false)
    }
  })
})

describe('effectiveStatus fails closed', () => {
  const row = { status: 'eligible' as const, reasons: [], content_hash: 'a', override_status: null, override_reason: null }
  it('treats an unassessed page as pending', () => expect(effectiveStatus('/blog/x', null, 'a').status).toBe('pending'))
  it('honours a current assessment', () => expect(effectiveStatus('/blog/x', row, 'a').status).toBe('eligible'))
  it('returns to pending when the text changes', () => expect(effectiveStatus('/blog/x', row, 'b').status).toBe('pending'))
  it('lets an override win', () =>
    expect(effectiveStatus('/blog/x', { ...row, override_status: 'ineligible', override_reason: 'r' }, 'a').status).toBe('ineligible'))
  it('never opens a never-ads path, even by override', () => {
    for (const p of ['/shop', '/shop/basket', '/admin', '/auth/login', '/contact', '/privacy', '/podcasts-like/serial', '/bookshop/books'])
      expect(effectiveStatus(p, { ...row, override_status: 'eligible', override_reason: 'r' }, 'a').status, p).toBe('ineligible')
  })
  it('only eligible loads ads', () =>
    expect((['eligible', 'restricted', 'ineligible', 'pending'] as const).filter(adsAllowed)).toEqual(['eligible']))
})

describe('assessPage', () => {
  it('passes a substantial ordinary article', () =>
    expect(assessPage({ pageType: 'blog', title: 'Best heist podcasts', text: words(700) }).status).toBe('eligible'))
  it('fails thin pages', () =>
    expect(assessPage({ pageType: 'podcast', title: 'X', text: words(60) }).status).toBe('ineligible'))
  it('counts only original words', () =>
    expect(assessPage({ pageType: 'podcast', title: 'X', text: words(400), originalWords: 20 }).status).toBe('ineligible'))
  it('restricts child abuse on a single title mention', () =>
    expect(assessPage({ pageType: 'blog', title: 'The grooming scandal', text: words(900) }).status).toBe('restricted'))
  it('restricts a page centred on sexual violence but not a passing mention', () => {
    expect(assessPage({ pageType: 'blog', title: 'T', text: `${words(650)} ${words(5, 'rape')}` }).status).toBe('restricted')
    expect(assessPage({ pageType: 'blog', title: 'T', text: `${words(3000)} rape` }).status).toBe('eligible')
  })
  it('restricts named cases even when the wording is careful', () => {
    for (const title of ['Soham murders: the true story', 'Where is Madeleine McCann now?', 'Lucy Letby timeline', 'JonBenét Ramsey'])
      expect(assessPage({ pageType: 'blog', title, text: words(1500) }).status, title).toBe('restricted')
  })
  it('treats reading lists as commercial', () =>
    expect(assessPage({ pageType: 'blog', title: 'Best fraud books and audiobooks', text: words(1500) }).status).toBe('ineligible'))
  it('catches press-release copy like the Miami Mystery listing', () => {
    const r = assessPage({ pageType: 'podcast', title: 'X', text: `NEW YORK (September 22, 2026) — On October 16 ${words(400)}` })
    expect(r.status).toBe('ineligible')
    expect(r.reasons.join()).toMatch(/press-release/)
  })
  it('fails buying guides and pages crowded with products', () => {
    expect(assessPage({ pageType: 'blog', title: 'Gifts', text: words(900), commercialPage: true }).status).toBe('ineligible')
    expect(assessPage({ pageType: 'blog', title: 'Books', text: words(900), commercialLinks: 12 }).status).toBe('ineligible')
  })
})

describe('content builders', () => {
  const pod = { title: 'P', description: 'A b c.', short_description: 'A b c.', newsletter_worthy_summary: 'A b c.', quick_verdict: 'Good if US true crime interests you', best_episode_to_start: 'Episode 1', host_bio: null }
  it('counts repeated podcast copy once and ignores bulk defaults', () =>
    expect(podcastInput(pod, {}).text).toBe('A b c.'))
  it('does not count copied fields as original', () =>
    expect(podcastInput({ ...pod, description: 'One two three four.' }, { copied: ['description'] }).originalWords).toBe(3))
  it('counts product placements in MDX', () =>
    expect(countCommercialLinks('<AffiliateProduct slug="a" />\n<FurtherReading slugs="b, c" />')).toBe(3))
  it('hashes the same words the same way', () => {
    const post = { title: 'T', description: 'D', content: 'Hello **world**', faqs: [] } as any
    expect(contentHash(blogInput(post).text)).toBe(contentHash(blogInput({ ...post, content: 'Hello   world' }).text))
  })
})
