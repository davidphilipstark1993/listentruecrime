'use client'
import { useEffect, useState, type ReactNode } from 'react'
import { PROMOTED_NOTE, SPONSOR_NOTE } from '@/lib/ads/config'
import { inWindow } from '@/lib/ads/schedule'
import { pickFairly } from '@/lib/ads/rotation'
import type { AdLayout } from '@/lib/ads/placements'
import type { PublicAd } from '@/lib/ads/types'
import { AdCard } from './ad-card'
import { cn } from '@/lib/utils'

interface Props {
  ads: PublicAd[]
  placement: string
  layout: AdLayout
  maxAds: number
  className?: string
  /** Shown instead when nothing is live, e.g. once the last advert has ended. */
  fallback?: ReactNode
}

const MAX_TIMEOUT = 2 ** 31 - 1

/**
 * Owns the wrapper as well as the cards, so when nothing is showable the
 * whole slot (padding, borders and all) disappears rather than leaving a gap.
 *
 * First render matches the server HTML exactly (visibleAtRender). After
 * hydration it re-checks the clock and schedules itself for the next advert
 * start or end, so scheduled adverts appear and expired ones vanish on time
 * even when the page itself is cached.
 *
 * When more campaigns share a slot than it shows at once, the browser picks at
 * random on each page view, because a cached page would show everyone the same
 * one. Until it has picked, the space is held but blank, so nothing jumps and no
 * campaign gets an impression it wasn't given.
 */
export function AdSlotClient({ ads, placement, layout, maxAds, className, fallback }: Props) {
  const [now, setNow] = useState<number | null>(null)
  const [seed, setSeed] = useState<number | null>(null)

  useEffect(() => setSeed(Math.random()), [])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      const t = Date.now()
      setNow(t)
      const next = ads
        .flatMap(a => [a.startsAt, a.endsAt])
        .filter((d): d is string => Boolean(d))
        .map(d => new Date(d).getTime())
        .filter(ms => ms > t)
        .sort((a, b) => a - b)[0]
      if (next) timer = setTimeout(tick, Math.min(next - t + 250, MAX_TIMEOUT))
    }
    tick()
    return () => clearTimeout(timer)
  }, [ads])

  const live = ads.filter(a => (now === null ? a.visibleAtRender : inWindow(a.startsAt, a.endsAt, now)))
  const rotates = live.length > maxAds && live[0].sponsored
  const choosing = rotates && seed === null
  const visible = rotates && seed !== null ? pickFairly(live, maxAds, seed) : live.slice(0, maxAds)
  if (visible.length === 0) return fallback ?? null

  // Two adverts share a row as stacked cards rather than two cramped side-by-side panels
  const effective: AdLayout = layout === 'feature' && visible.length > 1 ? 'card' : layout

  // A slot is either all campaign adverts or all house adverts (see fitsSlot)
  const sponsored = visible[0].sponsored

  return (
    <aside aria-label={sponsored ? 'Advertisement' : 'Recommended from our network'} className={className}>
      <div className={cn(visible.length > 1 && 'grid gap-5 sm:grid-cols-2', choosing && 'invisible')}>
        {visible.map(ad => (
          <AdCard key={ad.id} ad={ad} layout={effective} placement={placement} uniform={visible.length > 1} waiting={choosing} />
        ))}
      </div>
      {sponsored && <p className="text-stone-subtle text-2xs mt-2">{placement.startsWith('sponsor_') ? SPONSOR_NOTE : PROMOTED_NOTE}</p>}
    </aside>
  )
}
