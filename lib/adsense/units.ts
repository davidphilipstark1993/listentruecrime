import { contentHash } from './hash'
import { pageMayLoadAds } from './queries'

// The two in-content units on articles and podcast pages. Each needs an ad unit created
// in AdSense (Ads > By ad unit > Display); its numeric ID goes in the variable below.
// Without an ID that unit is not rendered.

/** An AdSense slot ID is digits only. Anything else counts as unset. */
export function slotId(raw: string | undefined): string | null {
  const v = (raw ?? '').trim().replace(/^"+|"+$/g, '')
  return /^\d{6,}$/.test(v) ? v : null
}

export interface InContentSlots {
  /** Below the opening section. */
  top: string | null
  /** About halfway through. */
  mid: string | null
}

/** The units this page may show: none unless the page is eligible, exactly as for <AdCode>. */
export async function inContentSlots(path: string, text: string): Promise<InContentSlots> {
  const top = slotId(process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP)
  const mid = slotId(process.env.NEXT_PUBLIC_ADSENSE_SLOT_MID)
  if ((!top && !mid) || !(await pageMayLoadAds(path, contentHash(text)))) return { top: null, mid: null }
  return { top, mid }
}
