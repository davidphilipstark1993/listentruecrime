import { createAdminClient } from '@/lib/supabase/admin'
import { stripHtml } from '@/lib/utils'
import { getAllPosts } from '@/lib/blog'
import { getAllCases } from '@/lib/cases'
import { getProfileExtras } from '@/lib/seo/podcast-profile-extras'
import { getGuide } from '@/content/podcasts/guides'
import { getAssessment } from '@/content/podcasts/assessments'
import { assessPage, type Assessment, type PageType } from './classify'
import { blogInput, caseInput, hubText, HUB_PAGES, podcastInput } from './content'
import { contentHash } from './hash'

export interface InventoryPage {
  path: string
  pageType: PageType
  title: string
  hash: string
  assessment: Assessment
}

const PAGE = 1000

/** Reads every row of a select; Supabase returns at most 1,000 per request. */
export async function readAll<T>(table: string, columns: string, filter?: [string, unknown]): Promise<T[]> {
  const db = createAdminClient()
  const rows: T[] = []
  for (let from = 0; ; from += PAGE) {
    let q = db.from(table).select(columns).range(from, from + PAGE - 1)
    if (filter) q = q.eq(filter[0], filter[1])
    const { data, error } = await q
    if (error) throw new Error(`${table}: ${error.message}`)
    rows.push(...((data ?? []) as T[]))
    if ((data ?? []).length < PAGE) return rows
  }
}

/** Every page that could carry Google ads, with its automatic assessment as of now. */
export async function getInventory(): Promise<InventoryPage[]> {
  const [podcasts, facts] = await Promise.all([
    readAll<any>('podcasts', 'id, slug, title, description, short_description, newsletter_worthy_summary, quick_verdict, best_episode_to_start, host_bio', ['is_published', true]),
    readAll<{ podcast_id: string; copied_fields: string[] }>('podcast_feed_facts', 'podcast_id, copied_fields').catch(() => []),
  ])
  const copied = new Map(facts.map(f => [f.podcast_id, f.copied_fields]))

  return [
    ...HUB_PAGES.map(h => ({
      path: h.path, pageType: 'hub' as const, title: h.title, hash: contentHash(hubText(h.path)),
      assessment: { status: h.status, reasons: [h.reason], words: 0 },
    })),
    ...getAllPosts().map(p => {
      const input = blogInput(p)
      return { path: `/blog/${p.slug}`, pageType: 'blog' as const, title: p.title, hash: contentHash(input.text), assessment: assessPage(input) }
    }),
    ...getAllCases().map(c => {
      const input = caseInput(c)
      return { path: `/cases/${c.slug}`, pageType: 'case' as const, title: c.name, hash: contentHash(input.text), assessment: assessPage(input) }
    }),
    ...podcasts.map(p => {
      const input = podcastInput(
        // The page strips markup from these two before use; do the same here.
        { ...p, description: stripHtml(p.description), short_description: stripHtml(p.short_description) }, { assessment: getAssessment(p.slug), guide: getGuide(p.slug) ?? undefined, extras: getProfileExtras(p.slug) ?? undefined, copied: copied.get(p.id) ?? [] })
      return { path: `/podcasts/${p.slug}`, pageType: 'podcast' as const, title: p.title, hash: contentHash(input.text), assessment: assessPage(input) }
    }),
  ]
}
