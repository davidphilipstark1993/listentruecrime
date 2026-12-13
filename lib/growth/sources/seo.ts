import { ukDate } from '../dates'
import { fetchRetry } from '../http'
import { SourceError, type CollectorResult } from '../types'

const BASE = 'https://listentruecrime.com'
const SAMPLE = 60
const UA = { 'User-Agent': 'ListenTrueCrime-SiteCheck/1.0' }

export async function fetchSitemapUrls(source: string): Promise<string[]> {
  const xml = await (await fetchRetry(`${BASE}/sitemap.xml`, { headers: UA }, { source, timeoutMs: 60_000 })).text()
  const urls = Array.from(new Set(Array.from(xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g), m => m[1].replace(/&amp;/g, '&'))))
  if (!urls.length) throw new SourceError('invalid_response', 'The sitemap contains no URLs')
  return urls
}

/** Home, then pages earning clicks, then hubs and guides, then everything else. Sitemap URLs only. */
export function priorityUrls(sitemap: string[], topPages: string[]): string[] {
  const inSitemap = new Set(sitemap)
  const depth = (u: string) => new URL(u).pathname.split('/').filter(Boolean).length
  return Array.from(new Set([
    ...sitemap.filter(u => depth(u) === 0),
    ...topPages.filter(u => inSitemap.has(u)),
    ...sitemap.filter(u => depth(u) === 1),
    ...sitemap.filter(u => u.includes('/blog/')),
    ...sitemap,
  ]))
}

/** Priority pages every day, plus a slice of the rest that moves on daily. */
export function dailySample(urls: string[], date: string, size: number): string[] {
  if (urls.length <= size) return urls
  const fixed = urls.slice(0, Math.floor(size / 2))
  const rest = urls.slice(fixed.length)
  const take = size - fixed.length
  const start = (Math.floor(Date.parse(date) / 86_400_000) * take) % rest.length
  return [...fixed, ...Array.from({ length: take }, (_, i) => rest[(start + i) % rest.length])]
}

export function pageProblems(url: string, status: number, html: string, robotsHeader: string | null): string[] {
  if (status !== 200) return [`HTTP ${status}`]
  const problems: string[] = []
  const tags = html.match(/<(?:meta|link)\b[^>]*>/gi) ?? []
  const find = (attr: RegExp) => tags.find(t => attr.test(t))
  const value = (tag: string | undefined, name: string) => tag?.match(new RegExp(`\\b${name}=["']([^"']*)["']`, 'i'))?.[1]?.trim()
  if (/noindex/i.test(`${value(find(/name=["']robots["']/i), 'content') ?? ''} ${robotsHeader ?? ''}`)) problems.push('noindex but in sitemap')
  const canonical = value(find(/rel=["']canonical["']/i), 'href')?.replace(/&amp;/g, '&')
  if (!canonical) problems.push('no canonical')
  else if (canonical.replace(/\/$/, '') !== url.replace(/\/$/, '')) problems.push('canonical points elsewhere')
  if (!/<title[^>]*>\s*[^<\s]/i.test(html)) problems.push('no title')
  if (!value(find(/name=["']description["']/i), 'content')) problems.push('no meta description')
  if (!/<h1\b/i.test(html)) problems.push('no H1')
  return problems
}

export async function collectSeo(now: Date): Promise<CollectorResult> {
  const urls = await fetchSitemapUrls('technical_seo')
  const robots = await (await fetchRetry(`${BASE}/robots.txt`, { headers: UA }, { source: 'technical_seo' })).text()
  const missing = await fetch(`${BASE}/growth-check-page-that-does-not-exist`, { headers: UA, signal: AbortSignal.timeout(30_000) })
    .then(r => r.status).catch(() => 0)
  const everyone = robots.split(/(?=^User-Agent:)/im).find(b => /^User-Agent:\s*\*/i.test(b)) ?? ''

  const sample = dailySample(priorityUrls(urls, []), ukDate(now), SAMPLE)
  const issues: { path: string; problems: string[] }[] = []
  const queue = [...sample]
  let unreachable = 0
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      const path = new URL(url).pathname
      try {
        const res = await fetch(url, { headers: UA, redirect: 'manual', signal: AbortSignal.timeout(30_000) })
        const problems = pageProblems(url, res.status, await res.text(), res.headers.get('x-robots-tag'))
        if (problems.length) issues.push({ path, problems })
      } catch {
        unreachable++
        issues.push({ path, problems: ['did not respond'] })
      }
    }
  }))
  if (unreachable === sample.length) throw new SourceError('network', 'None of the sampled pages responded')

  return {
    dataThrough: ukDate(now),
    detail: {
      sitemap_urls: urls.length,
      sampled: sample.length,
      checks: [
        { name: 'Sitemap loads and lists pages', ok: true },
        { name: 'robots.txt allows crawling', ok: !/^Disallow:\s*\/\s*$/im.test(everyone) },
        { name: 'robots.txt names the sitemap', ok: /^Sitemap:\s*https/im.test(robots) },
        { name: 'Missing pages return 404', ok: missing === 404 },
        { name: 'Sampled pages pass', ok: issues.length === 0 },
      ],
      issues: issues.sort((a, b) => a.path.localeCompare(b.path)),
    },
  }
}
