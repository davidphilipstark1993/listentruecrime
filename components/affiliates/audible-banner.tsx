'use client'
import { useEffect, useState } from 'react'
import { Headphones } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AffiliateLink } from '@/components/affiliates/affiliate-link'
import { AffiliateDisclosure } from '@/components/affiliates/affiliate-disclosure'

// Compact Audible free-trial card. The links come from
// NEXT_PUBLIC_AUDIBLE_UK_URL / NEXT_PUBLIC_AUDIBLE_US_URL exactly as entered
// (Amazon Associates links), so nothing is generated or rewritten here. With
// neither set, nothing renders: no broken or untagged link ever ships.
//
// Clicks go through <AffiliateLink>, which records them in GA (with consent)
// and in /api/affiliate-clicks as provider 'audible' with this placement.

const UK_URL = process.env.NEXT_PUBLIC_AUDIBLE_UK_URL?.trim() || ''
const US_URL = process.env.NEXT_PUBLIC_AUDIBLE_US_URL?.trim() || ''

const isHttps = (u: string) => {
  try { return new URL(u).protocol === 'https:' } catch { return false }
}

/** US visitors get the US link when there is one; everyone else the UK link. Exported for tests. */
export function pickAudibleLink(locale: string | null, uk: string, us: string): { href: string; marketplace: 'uk' | 'us' } | null {
  const okUk = isHttps(uk) ? uk : ''
  const okUs = isHttps(us) ? us : ''
  const wantsUs = /^en-US$/i.test(locale ?? '')
  if (wantsUs && okUs) return { href: okUs, marketplace: 'us' }
  if (okUk) return { href: okUk, marketplace: 'uk' }
  if (okUs) return { href: okUs, marketplace: 'us' }
  return null
}

interface AudibleBannerProps {
  /** Where on the page it sits, e.g. 'podcast-sidebar', 'blog-top'. Stored with each click. */
  placement: string
  className?: string
}

export function AudibleBanner({ placement, className }: AudibleBannerProps) {
  // Server render and first paint use the UK link; swap after hydration for US browsers.
  const [link, setLink] = useState(() => pickAudibleLink(null, UK_URL, US_URL))
  useEffect(() => {
    setLink(pickAudibleLink(navigator.language, UK_URL, US_URL))
  }, [])
  if (!link) return null

  return (
    <aside aria-label="Audible free trial" className={cn('not-prose card p-5', className)}>
      <div className="flex items-start gap-3 mb-3">
        <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
          <Headphones size={16} className="text-amber-300" aria-hidden="true" />
        </div>
        <div>
          <p className="text-stone text-sm font-medium leading-snug">More true crime for your commute</p>
          <p className="text-stone-muted text-xs leading-relaxed mt-1">
            Try Audible free: true crime audiobooks, plus podcasts and originals you won’t find elsewhere. New members only; cancel any time.
          </p>
        </div>
      </div>
      <AffiliateLink provider="audible" href={link.href} marketplace={link.marketplace} placement={placement} className="w-full justify-center">
        Start your free Audible trial
      </AffiliateLink>
      <AffiliateDisclosure providers={['audible']} variant="compact" className="mt-3" />
    </aside>
  )
}
