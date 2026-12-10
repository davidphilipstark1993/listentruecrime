import type { BlogPost } from '@/lib/blog'

/**
 * Themed groupings shown on /true-crime-documentaries. A collection is built
 * from tags (matched case-insensitively) and/or the `screen` badge, and is only
 * shown once it holds enough guides to be useful, so the hub never renders a
 * thin or empty section.
 */
export interface DocumentaryCollection {
  id: string
  title: string
  blurb: string
  tags?: string[]
  /** Matches when the post's `screen` badge does NOT mention Netflix. */
  beyondNetflix?: boolean
  /** Extra tags that count towards `beyondNetflix` (e.g. a Netflix doc that is also on Hulu). */
  alsoTags?: string[]
}

export const MIN_COLLECTION_SIZE = 3

export const DOCUMENTARY_COLLECTIONS: DocumentaryCollection[] = [
  {
    id: 'courtroom',
    title: 'Courtroom and trial documentaries',
    blurb: 'Cases decided, or still being fought, in court: verdicts, appeals, retrials and parole.',
    tags: ['Courtroom', 'Celebrity trials'],
  },
  {
    id: 'missing-persons',
    title: 'Missing persons documentaries',
    blurb: 'Disappearances, searches and what investigators eventually found.',
    tags: ['Missing persons'],
  },
  {
    id: 'cults-cons',
    title: 'Cults, cons and coercive control',
    blurb: 'Self-styled prophets, fraudsters, catfishers and abusers who controlled the people around them.',
    tags: ['Cults', 'Fraud', 'Cyberstalking', 'Sex trafficking'],
  },
  {
    id: 'unsolved-wrongly-accused',
    title: 'Unsolved cases and the wrongly accused',
    blurb: 'Open questions, cold cases, and people police or the public got wrong.',
    tags: ['Unsolved', 'Unsolved murders', 'Cold cases', 'Wrongful conviction', 'Wrongly accused', 'Police failures'],
  },
  {
    id: 'uk-international',
    title: 'UK and international cases',
    blurb: 'British, Australian, European and Indian cases behind Netflix and TV titles.',
    tags: ['UK crime', 'UK cases', 'UK true crime', 'Scotland', 'Spain', 'Australian true crime', 'Indian true crime'],
  },
  {
    id: 'beyond-netflix',
    title: 'Beyond Netflix: Hulu, Prime Video, Paramount+, ITV and more',
    blurb: 'Documentaries and dramas on other services, plus Netflix titles that have a rival version elsewhere.',
    beyondNetflix: true,
    alsoTags: ['Hulu', 'Prime Video'],
  },
]

function lower(list: string[] | undefined): Set<string> {
  return new Set((list ?? []).map(t => t.toLowerCase()))
}

export function postInCollection(post: BlogPost, c: DocumentaryCollection): boolean {
  const postTags = lower(post.tags)
  if (c.tags && c.tags.some(t => postTags.has(t.toLowerCase()))) return true
  if (c.beyondNetflix) {
    if (post.screen && !/netflix/i.test(post.screen)) return true
    if (c.alsoTags && c.alsoTags.some(t => postTags.has(t.toLowerCase()))) return true
  }
  return false
}

/** Collections with at least `min` guides, each with its posts in the order given. */
export function getDocumentaryCollections(
  posts: BlogPost[],
  min: number = MIN_COLLECTION_SIZE,
): { collection: DocumentaryCollection; posts: BlogPost[] }[] {
  return DOCUMENTARY_COLLECTIONS.map(collection => ({
    collection,
    posts: posts.filter(p => postInCollection(p, collection)),
  })).filter(g => g.posts.length >= min)
}
