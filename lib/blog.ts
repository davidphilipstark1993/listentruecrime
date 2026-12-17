import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import readingTime from 'reading-time'
import TAG_ALIASES from '@/lib/seo/tag-aliases.json'

const BLOG_DIR = path.join(process.cwd(), 'content/blog')

export interface BlogFAQ {
  q: string
  a: string
}

/** A book discussed in a reading-list article — emitted as ItemList/Book structured data. */
export interface BlogBook {
  title: string
  author: string
}

/** A podcast recommended in a list article — emitted as ItemList/PodcastSeries structured data. */
export interface BlogPodcast {
  name: string
  url: string
}

export interface NewsletterPitch {
  headline?: string
  body?: string
  button?: string
}

/** Frontmatter newsletterPitch: either just the body text, or { headline, body, button }. */
function parseNewsletterPitch(raw: unknown): NewsletterPitch | undefined {
  if (typeof raw === 'string') return raw.trim() ? { body: raw } : undefined
  if (!raw || typeof raw !== 'object') return undefined
  const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v : undefined)
  const { headline, body, button } = raw as Record<string, unknown>
  const pitch = { headline: text(headline), body: text(body), button: text(button) }
  return pitch.headline || pitch.body || pitch.button ? pitch : undefined
}

export interface BlogPost {
  slug: string
  title: string
  /** Search-result title, when it should differ from the on-page H1. Optional. */
  seoTitle?: string
  date: string
  updated?: string
  description: string
  category: string
  tags: string[]
  featured?: boolean
  image?: string
  /** Alt text for `image` (cover art). */
  imageAlt?: string
  author?: string          // author slug — defaults to 'david-stark'
  relatedPodcasts?: string[]
  /** Recommendation guide: relatedPodcasts (in order) are its picks, emitted as ItemList structured data. */
  podcastList?: boolean
  /** false hides the cross-promotion ad slot on this article (other pages unaffected). */
  crossPromo?: boolean
  /** Article-specific newsletter copy, used by the mid- and end-of-article boxes; omitted → the default copy. */
  newsletterPitch?: NewsletterPitch
  faqs?: BlogFAQ[]
  books?: BlogBook[]
  podcasts?: BlogPodcast[]
  /** What the screen title is, shown as a badge on cards, e.g. "Netflix documentary" or "Netflix drama". */
  screen?: string
  /**
   * Wholly/mostly affiliate page (e.g. a buying guide): the article's
   * purpose is recommending products with affiliate links. Shows an
   * "Ad" label next to the title (ASA/CAP) on top of the Amazon
   * disclosure. Mixed editorial pages leave this off and label the
   * individual links "(paid link)" instead. See AFFILIATES.md.
   */
  affiliatePage?: boolean
  content: string
  readingTime: string
  wordCount: number
}

function ensureBlogDir() {
  if (!fs.existsSync(BLOG_DIR)) fs.mkdirSync(BLOG_DIR, { recursive: true })
}

let postsCache: BlogPost[] | null = null

/** Every post, newest first. Parsed once per process (not in dev, so edits show); callers get their own array to sort. */
export function getAllPosts(): BlogPost[] {
  if (process.env.NODE_ENV === 'development') return readAllPosts()
  postsCache ??= readAllPosts()
  return [...postsCache]
}

function readAllPosts(): BlogPost[] {
  ensureBlogDir()
  const files = fs.readdirSync(BLOG_DIR).filter(f => f.endsWith('.mdx'))
  return files
    .map(file => {
      const slug = file.replace('.mdx', '')
      const raw = fs.readFileSync(path.join(BLOG_DIR, file), 'utf-8')
      const { data, content } = matter(raw)
      const rt = readingTime(content)
      return {
        slug,
        title: data.title ?? '',
        seoTitle: data.seoTitle,
        date: data.date ?? '',
        updated: data.updated,
        description: data.description ?? '',
        category: data.category ?? 'Uncategorised',
        tags: data.tags ?? [],
        featured: data.featured ?? false,
        image: data.image,
        imageAlt: typeof data.imageAlt === 'string' ? data.imageAlt : undefined,
        author: data.author ?? 'david-stark',
        relatedPodcasts: data.relatedPodcasts ?? [],
        podcastList: data.podcastList === true,
        crossPromo: data.crossPromo !== false,
        newsletterPitch: parseNewsletterPitch(data.newsletterPitch),
        faqs: data.faqs ?? [],
        books: data.books ?? [],
        podcasts: data.podcasts ?? [],
        screen: typeof data.screen === 'string' ? data.screen : undefined,
        affiliatePage: data.affiliatePage === true,
        content,
        readingTime: rt.text,
        wordCount: rt.words,
      } as BlogPost
    })
    .filter(p => p.title)
    // Several posts share the same publish date (e.g. a whole series
    // published together) — `slug` as a tiebreaker keeps the order fully
    // deterministic, since /blog's pagination depends on it never shifting
    // between requests.
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || a.slug.localeCompare(b.slug))
}

export function getPostBySlug(slug: string): BlogPost | null {
  ensureBlogDir()
  const filePath = path.join(BLOG_DIR, `${slug}.mdx`)
  if (!fs.existsSync(filePath)) return null
  const raw = fs.readFileSync(filePath, 'utf-8')
  const { data, content } = matter(raw)
  const rt = readingTime(content)
  return {
    slug,
    title: data.title ?? '',
    seoTitle: data.seoTitle,
    date: data.date ?? '',
    updated: data.updated,
    description: data.description ?? '',
    category: data.category ?? 'Uncategorised',
    tags: data.tags ?? [],
    featured: data.featured ?? false,
    image: data.image,
    imageAlt: typeof data.imageAlt === 'string' ? data.imageAlt : undefined,
    author: data.author ?? 'david-stark',
    relatedPodcasts: data.relatedPodcasts ?? [],
    podcastList: data.podcastList === true,
    crossPromo: data.crossPromo !== false,
    newsletterPitch: parseNewsletterPitch(data.newsletterPitch),
    faqs: data.faqs ?? [],
    books: data.books ?? [],
    podcasts: data.podcasts ?? [],
    screen: typeof data.screen === 'string' ? data.screen : undefined,
        affiliatePage: data.affiliatePage === true,
    content,
    readingTime: rt.text,
    wordCount: rt.words,
  }
}

export function getPostsByCategory(category: string): BlogPost[] {
  return getAllPosts().filter(
    p => p.category.toLowerCase() === category.toLowerCase()
  )
}

/** URL slug of a tag, with synonyms ("UK true crime", "British true crime") folded into one. */
export function tagSlug(tag: string): string {
  let slug = tagSlugs.get(tag)
  if (slug === undefined) {
    const own = slugifyCategory(tag)
    slug = (TAG_ALIASES as Record<string, string>)[own] ?? own
    tagSlugs.set(tag, slug)
  }
  return slug
}
const tagSlugs = new Map<string, string>()

export function getPostsByTag(tag: string): BlogPost[] {
  const slug = tagSlug(tag)
  return getAllPosts().filter(p => p.tags.some(t => tagSlug(t) === slug))
}

/** Tags that put a post in the Netflix & TV documentaries section (/true-crime-documentaries). Non-Netflix scripted dramas use 'TV drama'; `screen` says which it is. */
export const DOCUMENTARY_TAGS = ['Netflix', 'TV documentary', 'TV drama']

/** Case guides built around a Netflix or TV documentary, newest first. */
export function getDocumentaryPosts(): BlogPost[] {
  const wanted = new Set(DOCUMENTARY_TAGS.map(t => t.toLowerCase()))
  return getAllPosts().filter(p => p.tags.some(t => wanted.has(t.toLowerCase())))
}

export function getAllCategories(): { name: string; slug: string; count: number }[] {
  const posts = getAllPosts()
  const counts: Record<string, number> = {}
  posts.forEach(p => {
    counts[p.category] = (counts[p.category] || 0) + 1
  })
  return Object.entries(counts)
    .map(([name, count]) => ({
      name,
      slug: slugifyCategory(name),
      count,
    }))
    .sort((a, b) => b.count - a.count)
}

// Tags are matched case-insensitively (see getPostsByTag), so "Serial" and
// "serial" are one tag — aggregate by slug or the sitemap lists the same URL twice.
export function getAllTags(): { name: string; slug: string; count: number }[] {
  const posts = getAllPosts()
  const bySlug = new Map<string, { name: string; slug: string; count: number }>()
  posts.forEach(p => {
    const seen = new Set<string>()
    p.tags.forEach(tag => {
      const slug = tagSlug(tag)
      if (seen.has(slug)) return
      seen.add(slug)
      const entry = bySlug.get(slug)
      // Name the page after the tag it is addressed by, not after a synonym.
      const isOwnName = slugifyCategory(tag) === slug
      if (entry) {
        entry.count++
        if (isOwnName && slugifyCategory(entry.name) !== slug) entry.name = tag
      } else bySlug.set(slug, { name: tag, slug, count: 1 })
    })
  })
  return Array.from(bySlug.values()).sort((a, b) => b.count - a.count)
}

// A tag page is only a list of post cards, so with a handful of posts it is a
// thin near-duplicate of those posts. Below this it is noindexed and left out
// of the sitemap (still reachable for visitors). Raised from 3 to 5 on
// 13 Dec 2026: all tag pages together earned 1 click and 584 impressions in
// three months, and 21 of them sat in "Crawled - currently not indexed".
export const MIN_INDEXABLE_TAG_POSTS = 5

/**
 * Guides that feature a podcast (frontmatter relatedPodcasts), for linking from its page.
 * "Podcasts like X" guides first, then posts whose slug names the show, then newest.
 */
export function getGuidesForPodcast(podcastSlug: string, limit = 3): BlogPost[] {
  const key = podcastSlug.split('-')[0]
  const rank = (post: BlogPost) =>
    post.slug.startsWith('podcasts-like-') && post.slug.includes(key) ? 0 : post.slug.includes(key) ? 1 : 2
  return getAllPosts()
    .filter(post => post.relatedPodcasts?.includes(podcastSlug))
    .sort((a, b) => rank(a) - rank(b) || new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, limit)
}

// Main guide per topic (chosen Nov 2026 when the competing /best lists were
// retired, plus existing guides for other common case types). Podcast and
// /podcasts-like pages link to the first one that matches their case types.
const TOPIC_GUIDES: { slug: string; caseTypes: string[] }[] = [
  { slug: 'best-serial-killer-podcasts', caseTypes: ['serial killer'] },
  { slug: 'best-investigative-journalism-podcasts', caseTypes: ['investigative', 'journalism', 'systemic injustice'] },
  { slug: 'best-murder-mystery-podcasts', caseTypes: ['mystery', 'wrongful conviction'] },
  { slug: 'best-cult-podcasts', caseTypes: ['cult', 'cults'] },
  { slug: 'best-fraud-scam-podcasts', caseTypes: ['fraud', 'scam', 'white-collar crime', 'financial crime'] },
  { slug: 'best-cold-case-podcasts', caseTypes: ['cold case'] },
  { slug: 'best-missing-persons-podcasts', caseTypes: ['missing person'] },
]

/** Podcast-page guide list: guides that feature the show, plus the main topic guide for its case types. */
export function getGuidesForPodcastPage(podcastSlug: string, caseTypes: string[] | null, limit = 3): BlogPost[] {
  const guides = getGuidesForPodcast(podcastSlug, limit)
  const post = getTopicGuide(caseTypes)
  if (!post || guides.some(g => g.slug === post.slug)) return guides
  return [...guides.slice(0, limit - 1), post]
}

/** The main topic guide for a show's case types, if one matches. */
export function getTopicGuide(caseTypes: string[] | null): BlogPost | null {
  const types = (caseTypes ?? []).map(t => t.toLowerCase())
  const topic = TOPIC_GUIDES.find(g => g.caseTypes.some(t => types.includes(t)))
  return topic ? getPostBySlug(topic.slug) : null
}

export function getRelatedPosts(post: BlogPost, limit = 3): BlogPost[] {
  const all = getAllPosts().filter(p => p.slug !== post.slug)
  return all
    .map(p => {
      let score = 0
      if (p.category === post.category) score += 3
      p.tags.forEach(tag => {
        if (post.tags.includes(tag)) score++
      })
      return { post: p, score }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ post: p }) => p)
}

export function slugifyCategory(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export interface TOCEntry {
  id: string
  text: string
  level: number
}

export function extractTOC(content: string): TOCEntry[] {
  const headingRegex = /^(#{1,3})\s+(.+)$/gm
  const entries: TOCEntry[] = []
  let match: RegExpExecArray | null
  while ((match = headingRegex.exec(content)) !== null) {
    const level = match[1].length
    const rawText = match[2].replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*_]/g, '')
    const id = rawText
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    entries.push({ id, text: rawText, level })
  }
  return entries
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}
