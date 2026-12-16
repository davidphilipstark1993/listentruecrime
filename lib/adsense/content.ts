import type { Podcast } from '@/lib/types/database'
import type { BlogPost } from '@/lib/blog'
import type { CaseData } from '@/content/cases/data'
import type { ProfileExtras } from '@/lib/seo/podcast-profile-extras'
import type { PodcastAssessment } from '@/content/podcasts/assessments'
import { guideText, type PodcastGuide } from '@/content/podcasts/guides'
import { specificStart, specificVerdict } from '@/lib/podcast-facts/display'
import { countWords, type AssessInput } from './classify'

// The words each page is assessed on. The page and the audit script both call these,
// so the fingerprint stored at assessment is the one the page checks itself against.

const join = (parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join('\n').trim()
const strip = (s: string | null | undefined) => (s ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()

type PodcastText = Pick<Podcast, 'title' | 'description' | 'short_description' | 'newsletter_worthy_summary' | 'quick_verdict' | 'best_episode_to_start' | 'host_bio'>

/** The summary repeats the description on many imported rows; show it only when it adds something. */
export function distinctSummary(p: PodcastText): string | null {
  const s = strip(p.newsletter_worthy_summary)
  if (!s || /^strong candidate/i.test(s)) return null
  const seen = `${strip(p.description)} ${strip(p.short_description)}`.toLowerCase()
  return seen.includes(s.slice(0, 60).toLowerCase()) ? null : s
}

/** Likewise the description, when it only repeats the line under the title. */
export function distinctDescription(p: PodcastText): string | null {
  const d = strip(p.description)
  return d && d.toLowerCase() !== strip(p.short_description).toLowerCase() ? d : null
}

export function assessmentText(a: PodcastAssessment | undefined): string {
  if (!a) return ''
  return join([...a.summary, ...a.strengths, ...a.limits, a.startWith, ...a.compare.map(c => c.note)])
}

export function podcastInput(p: PodcastText, opts: { assessment?: PodcastAssessment; guide?: PodcastGuide; extras?: ProfileExtras; copied?: string[] }): AssessInput {
  const { assessment, guide, extras, copied = [] } = opts
  const own = (field: keyof PodcastText, text: string | null) => (copied.includes(field) ? '' : text)
  const extrasText = extras ? join([extras.intro, ...(extras.whoFor ?? []), ...(extras.faqs ?? []).flatMap(f => [f.q, f.a])]) : ''
  const original = join([
    assessmentText(assessment),
    // A guide is shown only when there is no assessment, so only one of them counts.
    !assessment && guide ? guideText(guide) : '',
    extrasText,
    own('short_description', strip(p.short_description)),
    own('description', distinctDescription(p)),
    own('newsletter_worthy_summary', distinctSummary(p)),
    own('host_bio', strip(p.host_bio)),
    specificVerdict(p.quick_verdict),
    // The page hides the old start line when an assessment or guide gives its own.
    !assessment && !guide && specificStart(p.best_episode_to_start),
  ])
  const text = join([original, ...copied.map(f => strip(p[f as keyof PodcastText]))])
  return { pageType: 'podcast', title: p.title, text, originalWords: countWords(original) }
}

/** Article text without MDX tags, link targets or markdown punctuation. */
export function mdxToText(mdx: string): string {
  return mdx
    .replace(/<[A-Z][\s\S]*?\/>/g, ' ')
    .replace(/<\/?[A-Za-z][^>]*>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[#*_>|`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function countCommercialLinks(mdx: string): number {
  const products = (mdx.match(/<AffiliateProduct\b/g) ?? []).length
  const shelves = Array.from(mdx.matchAll(/<FurtherReading\b[^>]*slugs="([^"]*)"/g))
    .reduce((n, m) => n + m[1].split(',').filter(s => s.trim()).length, 0)
  return products + shelves
}

export function blogInput(post: BlogPost): AssessInput {
  const faqs = (post.faqs ?? []).flatMap(f => [f.q, f.a])
  return {
    pageType: 'blog',
    title: post.title,
    text: join([post.title, post.description, mdxToText(post.content), ...faqs]),
    commercialLinks: countCommercialLinks(post.content),
    commercialPage: post.affiliatePage,
  }
}

export function caseInput(c: CaseData): AssessInput {
  return {
    pageType: 'case',
    title: c.name,
    text: join([
      c.name, ...c.summary, ...(c.timeline ?? []).map(t => `${t.date}: ${t.event}`),
      ...c.faqs.flatMap(f => [f.q, f.a]), ...c.podcasts.map(p => p.note),
    ]),
  }
}

/**
 * Pages made mostly of changing lists. Each was judged by hand (14 Dec 2026), not by
 * word count. Raise `version` after rewriting one and it returns to pending review.
 */
export const HUB_PAGES: { path: string; title: string; status: 'eligible' | 'ineligible'; reason: string; version: number }[] = [
  { path: '/', title: 'Homepage', status: 'eligible', reason: 'Editorial front page', version: 1 },
  { path: '/best-true-crime-podcasts', title: 'Best true crime podcasts', status: 'eligible', reason: 'Long-form ranked guide with reasons for each pick', version: 1 },
  { path: '/how-we-review', title: 'How we review', status: 'eligible', reason: 'Original methodology article', version: 1 },
  ...[
    ['/podcasts', 'All podcasts A–Z'], ['/new-true-crime-podcasts', 'New podcasts'], ['/editors-choice', "Editor's choice"],
    ['/true-crime-documentaries', 'Documentaries hub'], ['/cases', 'Cases index'], ['/blog', 'Blog index'], ['/newsletter', 'Newsletter archive'],
  ].map(([path, title]) => ({ path, title, status: 'ineligible' as const, reason: 'Navigation page: a list of links to other pages', version: 1 })),
]

export const hubText = (path: string) => `hub:${path}:v${HUB_PAGES.find(h => h.path === path)?.version ?? 0}`
