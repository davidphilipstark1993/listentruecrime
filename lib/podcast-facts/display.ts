import { feedIsCut } from './compute'
import type { Podcast } from '@/lib/types/database'
import type { PodcastFeedFacts } from './types'

const date = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const month = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)

export const formatFactDate = date

/**
 * How often the show publishes, from dates alone. Says nothing about intent: a show
 * that has been quiet is "no new episodes since", never "ended".
 */
export function publishingStatus(f: PodcastFeedFacts): string | null {
  if (!f.latest_episode_on) return null
  const quiet = days(f.latest_episode_on, f.checked_on)
  if (quiet > 120) return `No new episodes since ${month(f.latest_episode_on)}`
  const n = f.episodes_last_90 ?? 0
  if (n >= 60) return 'Daily or near daily'
  if (n >= 22) return 'Two or more a week'
  if (n >= 10) return 'About weekly'
  if (n >= 5) return 'About every two weeks'
  if (n >= 2) return 'About monthly'
  return 'Occasional'
}

export function lengthLabel(f: PodcastFeedFacts): string | null {
  if (!f.median_minutes) return null
  const { short_minutes: lo, long_minutes: hi, median_minutes: mid } = f
  if (lo && hi && hi - lo >= 10) return `Typically ${mid} min (most run ${lo} to ${hi})`
  return `About ${mid} min`
}

// Values that were bulk-filled across hundreds of imported rows. They may be wrong for
// any given show, so they are never shown as facts.
const BULK = new Set(['solo host', 'solo narrator', 'journalistic; measured'])
const isBulk = (v: string | null | undefined) => BULK.has((v ?? '').trim().toLowerCase())

export interface FactItem { label: string; value: string }

function episodesLabel(p: Podcast, f: PodcastFeedFacts | null): string | null {
  if (!f) return p.episode_count
  const apple = f.apple_episode_count
  if (f.episode_count && feedIsCut(f.episode_count, apple)) {
    return `${apple!.toLocaleString('en-GB')} on Apple Podcasts (the public feed holds the latest ${f.episode_count.toLocaleString('en-GB')})`
  }
  return f.episode_count ? `${f.episode_count.toLocaleString('en-GB')} in the feed` : null
}

/** Quick facts: read from the feed where we have one, else the editor's entries. */
export function quickFacts(p: Podcast, f: PodcastFeedFacts | null, countryName: string | null): FactItem[] {
  const items: [string, string | null | undefined][] = [
    ['Format', p.format_type?.replace(/^Serialized$/, 'Serialised')],
    ['Hosts', isBulk(p.host_style) ? null : p.host_style],
    ['Style', isBulk(p.factual_style) ? null : p.factual_style],
    ['Episodes', episodesLabel(p, f)],
    ['Episode length', f ? lengthLabel(f) : null],
    ['First episode', f?.first_episode_on ? date(f.first_episode_on) : null],
    ['Latest episode', f?.latest_episode_on ? date(f.latest_episode_on) : null],
    ['New episodes', f ? publishingStatus(f) : null],
    ['Published by', f?.publisher ?? p.producer],
    ['Country', countryName],
  ]
  return items.filter((i): i is [string, string] => Boolean(i[1]?.trim())).map(([label, value]) => ({ label, value }))
}

const GENERIC_VERDICT = /^(must listen|worth (?:a listen|your time)|for fans of the genre|good if (?:niche|.*true crime) interests you|good if you like .{0,12}true crime|strong candidate.*)\.?$/i

/** A verdict worth printing: one that says something about this show rather than about its country. */
export function specificVerdict(v: string | null | undefined): string | null {
  const t = v?.trim()
  return t && !GENERIC_VERDICT.test(t) ? t : null
}

const GENERIC_START = /^(?:(?:season|s) ?1,? ?)?(?:(?:episode|ep|e)\.? ?1)(?:\W+(?:listen |start |best |essential |heard )?.{0,40})?$|^(?:any|latest|most recent|start (?:at|from|with) (?:the beginning|episode 1|any)).{0,60}$|^from (?:the beginning|episode 1).{0,40}$/i

export function specificStart(v: string | null | undefined): string | null {
  const t = v?.trim()
  return t && !GENERIC_START.test(t) ? t : null
}
