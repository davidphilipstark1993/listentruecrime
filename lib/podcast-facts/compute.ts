// Pure calculations over a podcast feed, kept apart from fetching so they can be tested.

export interface RawItem {
  title?: string
  isoDate?: string
  pubDate?: string
  itunes?: { duration?: string; season?: string }
  episodeType?: string
  seasonNo?: string
}

/** "1:02:03", "62:03" or seconds, as whole minutes. Null when missing or implausible. */
export function toMinutes(d: string | undefined | null): number | null {
  const t = String(d ?? '').trim()
  if (!/^\d+(:\d{1,2}){0,2}(\.\d+)?$/.test(t)) return null
  const sec = t.split(':').reduce((n, p) => n * 60 + Number(p), 0)
  const min = Math.round(sec / 60)
  return min >= 1 && min <= 600 ? min : null
}

const day = (i: RawItem) => {
  const ms = Date.parse(i.isoDate ?? i.pubDate ?? '')
  return Number.isNaN(ms) ? null : new Date(ms).toISOString().slice(0, 10)
}

const at = (sorted: number[], q: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))]

/** Many hosts cut feeds at a round number, so the oldest item there isn't the first episode. */
const FEED_CAPS = new Set([50, 100, 150, 200, 250, 300, 400, 500, 1000])

/** These publishers leave only a few free episodes in the public feed, so its totals would mislead. */
export const PAYWALLED = /\b(audible|wondery)\b/i

/**
 * Apple lists far more episodes than the feed holds: the host only publishes the latest ones,
 * so the oldest item in the feed is not the first episode.
 */
export function feedIsCut(feedCount: number, appleCount: number | null | undefined): boolean {
  return appleCount != null && appleCount > feedCount * 1.5 + 5
}

export function feedStats(items: RawItem[], today: string, publisher = '', appleCount?: number | null) {
  const eps = items
    .map(i => ({ title: (i.title ?? '').replace(/\s+/g, ' ').trim(), date: day(i), minutes: toMinutes(i.itunes?.duration), type: (i.episodeType ?? 'full').toLowerCase(), season: i.seasonNo ?? i.itunes?.season }))
    .filter(e => e.title && (!e.date || e.date <= today))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
  const full = eps.filter(e => e.type !== 'trailer' && !/\btrailer\b|^introducing\b/i.test(e.title))
  const main = full.length ? full : eps
  const dated = main.filter(e => e.date)
  const mins = main.filter(e => e.type === 'full').map(e => e.minutes).filter((m): m is number => m != null && m >= 4).sort((a, b) => a - b)
  const partial = PAYWALLED.test(publisher)
  const capped = partial || FEED_CAPS.has(eps.length) || feedIsCut(main.length, appleCount)
  const cutoff = new Date(Date.parse(today) - 90 * 86_400_000).toISOString().slice(0, 10)
  const seasons = new Set(main.map(e => e.season).filter(Boolean))
  const first = capped ? undefined : dated[dated.length - 1]
  return {
    episode_count: partial ? null : main.length,
    first_episode_on: first?.date ?? null,
    first_episode_title: first?.title ?? null,
    latest_episode_on: dated[0]?.date ?? null,
    median_minutes: mins.length ? at(mins, 0.5) : null,
    short_minutes: mins.length >= 4 ? at(mins, 0.1) : null,
    long_minutes: mins.length >= 4 ? at(mins, 0.9) : null,
    episodes_last_90: dated.filter(e => e.date! >= cutoff).length,
    season_count: seasons.size || null,
    recent_episodes: main.slice(0, 5).map(e => ({ title: e.title.slice(0, 160), date: e.date, minutes: e.minutes })),
  }
}

const tokens = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean)
const N = 6

/** Share of our text's six-word runs that also appear in theirs (0 to 1). Short fields score 0. */
export function overlap(ours: string, theirs: string): number {
  const a = tokens(ours)
  if (a.length < N + 2) return 0
  const b = tokens(theirs)
  const runs = new Set<string>()
  for (let i = 0; i + N <= b.length; i++) runs.add(b.slice(i, i + N).join(' '))
  let hit = 0
  const total = a.length - N + 1
  for (let i = 0; i < total; i++) if (runs.has(a.slice(i, i + N).join(' '))) hit++
  return hit / total
}

/** At or above this share a field is treated as the makers' wording, not ours. */
export const COPIED_AT = 0.4
