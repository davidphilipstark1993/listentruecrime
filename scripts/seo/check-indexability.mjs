// Live check that what we ask Google to index is indexable, and what we
// exclude stays excluded. Read-only.
//
//   npm run seo:check                          (production)
//   npm run seo:check -- http://localhost:3000 (a local `next start`)
//
// Exits 1 on any failure.
const origin = (process.argv[2] ?? 'https://www.listentruecrime.com').replace(/\/$/, '')
const CANONICAL_ORIGIN = 'https://www.listentruecrime.com'
const CONCURRENCY = 8
const failures = []
const fail = (p, why) => failures.push(`${p}: ${why}`)

const decode = s => s?.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"')
const tags = (html, re) => (html.match(re) ?? [])
const attr = (tag, name) => decode(tag?.match(new RegExp(`${name}="([^"]*)"`))?.[1])

async function get(path, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(origin + path, { redirect: 'manual', headers: { 'user-agent': 'ltc-indexability-check' }, signal: AbortSignal.timeout(60000) })
      const html = await res.text()
      if (res.status >= 500 && i < tries) throw new Error(String(res.status))
      const metas = tags(html, /<meta [^>]*>/g)
      return {
        status: res.status,
        location: res.headers.get('location'),
        robots: metas.filter(m => /name="(robots|googlebot)"/.test(m)).map(m => attr(m, 'content')).join(', ') + (res.headers.get('x-robots-tag') ?? ''),
        canonicals: tags(html, /<link [^>]*rel="canonical"[^>]*>/g).map(l => attr(l, 'href')),
        ogUrl: attr(metas.find(m => /property="og:url"/.test(m)), 'content'),
        title: html.match(/<title>([\s\S]*?)<\/title>/)?.[1],
        html,
      }
    } catch (err) {
      if (i >= tries) return { status: 0, robots: '', canonicals: [], html: '', error: String(err) }
      await new Promise(r => setTimeout(r, 1500 * i))
    }
  }
}

const sitemap = (await get('/sitemap.xml')).html
const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => decode(m[1]))
if (locs.length < 500) fail('/sitemap.xml', `only ${locs.length} URLs`)
if (new Set(locs).size !== locs.length) fail('/sitemap.xml', 'duplicate URLs')
for (const m of sitemap.matchAll(/<lastmod>(.*?)<\/lastmod>/g)) {
  if (new Date(m[1]) > new Date(Date.now() + 86400000)) { fail('/sitemap.xml', `future lastmod ${m[1]}`); break }
}

// 1. Everything in the sitemap: 200, indexable, self-canonical, no borrowed og:url, unique title.
const titles = new Map()
const queue = [...locs]
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  for (let loc; (loc = queue.pop()); ) {
    const path = loc.replace(CANONICAL_ORIGIN, '') || '/'
    if (path.startsWith('http')) { fail(loc, 'not on the canonical host'); continue }
    const r = await get(path)
    if (r.status !== 200) { fail(path, `status ${r.status} ${r.error ?? ''}`); continue }
    if (/noindex/i.test(r.robots)) fail(path, 'in sitemap but noindex')
    if (r.canonicals.length !== 1 || r.canonicals[0].replace(/\/$/, '') !== loc.replace(/\/$/, '')) fail(path, `canonical ${r.canonicals.join(' + ') || 'missing'}`)
    if (r.ogUrl && r.ogUrl.replace(/\/$/, '') !== loc.replace(/\/$/, '')) fail(path, `og:url ${r.ogUrl}`)
    titles.set(r.title, [...(titles.get(r.title) ?? []), path])
  }
}))
for (const [title, paths] of titles) if (paths.length > 1) fail(paths.join(' '), `same title "${title}"`)

// 2. Deliberate exclusions stay excluded and out of the sitemap.
const inSitemap = new Set(locs.map(l => l.replace(CANONICAL_ORIGIN, '')))
for (const path of ['/auth/login', '/auth/error', '/shop/basket', '/rate', '/promote-your-podcast/contact', '/browse?q=Murder', '/podcasts-like/serial', '/best/cold-case']) {
  const r = await get(path)
  if (r.status === 200 && !/noindex/i.test(r.robots)) fail(path, 'should be noindex')
  if (r.canonicals.some(c => c.replace(/\/$/, '') === CANONICAL_ORIGIN)) fail(path, 'canonical points at the homepage')
  if (inSitemap.has(path)) fail(path, 'excluded page is in the sitemap')
}
const admin = await get('/admin')
if (![301, 302, 307, 308].includes(admin.status) || !admin.location?.includes('/auth/login')) fail('/admin', 'not redirected to login')

// 3. Merged URLs reach their replacement in one hop, and missing pages are real 404s.
for (const [from, to] of Object.entries({
  '/podcasts/bear-brook-nhpr': '/podcasts/bear-brook',
  '/podcasts-like/bear-brook-nhpr': '/podcasts-like/bear-brook',
  '/podcasts-like/cults-parcast': '/podcasts-like/cults',
  '/podcasts-like/casefile': '/blog/podcasts-like-casefile',
  '/podcasts-like/teachers-pet': '/podcasts-like/the-teachers-pet',
  '/blog/tag/uk-true-crime': '/blog/tag/uk-crime',
  '/category/cult': '/category/cults',
  '/best/murder-mystery': '/blog/best-murder-mystery-podcasts',
})) {
  const r = await get(from)
  if (![301, 308].includes(r.status)) { fail(from, `expected a permanent redirect, got ${r.status}`); continue }
  const target = new URL(r.location, origin).pathname
  if (target !== to) fail(from, `redirects to ${target}, expected ${to}`)
  else if ((await get(to)).status !== 200) fail(from, `target ${to} is not a 200`)
}
const missing = await get('/podcasts/this-podcast-does-not-exist')
if (missing.status !== 404) fail('/podcasts/<missing>', `status ${missing.status}, expected 404`)

console.log(`Checked ${locs.length} sitemap URLs on ${origin}`)
if (failures.length) {
  console.error(`\n${failures.length} failure(s):\n` + failures.slice(0, 100).join('\n'))
  process.exit(1)
}
console.log('All indexability checks passed.')
