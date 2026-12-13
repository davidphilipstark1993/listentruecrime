'use client'
import { useEffect, useRef, useState } from 'react'
import { getPlacement } from '@/lib/ads/placements'
import type { PublicAd } from '@/lib/ads/types'

const WIDTHS = [{ label: 'Mobile', px: 375 }, { label: 'Desktop', px: 768 }]

/**
 * Shows a campaign advert exactly as visitors will see it, before or after the
 * campaign runs. Uses the same /ad-preview frame as the advert form: never
 * tracked, never clickable, and it holds no data until this page sends it some.
 */
export function CampaignPreview({ items }: { items: { ad: PublicAd; placement: string }[] }) {
  const [index, setIndex] = useState(0)
  const [width, setWidth] = useState(375)
  const [height, setHeight] = useState(200)
  const [ready, setReady] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  const item = items[index] ?? items[0]

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return
      if (e.data?.type === 'ad-preview-ready') setReady(true)
      if (e.data?.type === 'ad-preview-height') setHeight(Math.max(120, Math.ceil(e.data.height)))
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  useEffect(() => {
    if (!ready || !item) return
    const draft = { ad: item.ad, placement: item.placement, layout: getPlacement(item.placement)?.layout ?? 'promoted' }
    frame.current?.contentWindow?.postMessage({ type: 'ad-preview-draft', draft }, window.location.origin)
  }, [ready, item])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {WIDTHS.map(w => (
          <button key={w.px} type="button" onClick={() => setWidth(w.px)} aria-pressed={width === w.px}
            className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${width === w.px ? 'border-crimson/50 text-stone bg-crimson/10' : 'border-white/10 text-stone-muted hover:text-stone'}`}>
            {w.label}
          </button>
        ))}
        {items.length > 1 && (
          <select aria-label="Advert and placement to preview" className="input-base !w-auto !py-1.5 !text-xs" value={index} onChange={e => setIndex(Number(e.target.value))}>
            {items.map((it, i) => <option key={`${it.ad.id}-${it.placement}`} value={i}>{it.ad.title}: {getPlacement(it.placement)?.label}</option>)}
          </select>
        )}
      </div>
      <div className="rounded-xl border border-white/[0.08] bg-ink-950 overflow-auto">
        <iframe ref={frame} src="/ad-preview" title="Campaign preview" style={{ width, maxWidth: '100%', height, border: 0, display: 'block', margin: '0 auto' }} />
      </div>
      <p className="text-2xs text-stone-subtle">Not tracked, and the button doesn&apos;t navigate. For the newsletter slot, use Preview in This Week&apos;s Newsletter to see the email itself.</p>
    </div>
  )
}
