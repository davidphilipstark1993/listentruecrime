import type { PodcastGuide } from './types'
import { GUIDES_01 } from './batch-01'
import { GUIDES_02 } from './batch-02'
import { GUIDES_03 } from './batch-03'
import { GUIDES_04 } from './batch-04'
import { GUIDES_05 } from './batch-05'
import { GUIDES_06 } from './batch-06'
import { GUIDES_07 } from './batch-07'
import { GUIDES_08 } from './batch-08'
import { GUIDES_09 } from './batch-09'

export type { PodcastGuide } from './types'
export { ORDER_LABEL } from './types'

export const PODCAST_GUIDES: Record<string, PodcastGuide> = {
  ...GUIDES_01, ...GUIDES_02, ...GUIDES_03, ...GUIDES_04, ...GUIDES_05,
  ...GUIDES_06, ...GUIDES_07, ...GUIDES_08, ...GUIDES_09,
}

export function getGuide(slug: string): PodcastGuide | null {
  return PODCAST_GUIDES[slug] ?? null
}

/** Every word of a guide that is ours, for the ad-eligibility word count. */
export function guideText(g: PodcastGuide): string {
  return [
    ...g.about, g.format, g.suits, g.start,
    ...(g.warnings ?? []),
    ...(g.compare ?? []).map(c => `${c.title}: ${c.note}`),
  ].join('\n')
}
