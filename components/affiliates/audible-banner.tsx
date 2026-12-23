'use client'
import { useEffect, useState } from 'react'
import { Headphones } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AffiliateLink } from '@/components/affiliates/affiliate-link'
import { AffiliateDisclosure } from '@/components/affiliates/affiliate-disclosure'
import { pickAudibleLink } from '@/lib/affiliates/audible'
import { isUsTimeZone } from '@/lib/affiliates/providers'

// Compact Audible free-trial card. The link always carries an Associates tag: see
// lib/affiliates/audible.ts, which also explains the env variables.
//
// Clicks go through <AffiliateLink>, which records them in GA (with consent)
// and in /api/affiliate-clicks as provider 'audible' with this placement.

const ENV = {
  uk: process.env.NEXT_PUBLIC_AUDIBLE_UK_URL,
  us: process.env.NEXT_PUBLIC_AUDIBLE_US_URL,
  usTag: process.env.NEXT_PUBLIC_AMAZON_US_TAG,
}

/** By time zone, like <AffiliateLink>: many browsers outside the US report en-US. */
function inUs(): boolean {
  try {
    return isUsTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone)
  } catch {
    return false
  }
}

interface AudibleBannerProps {
  /** Where on the page it sits, e.g. 'podcast-sidebar', 'blog-top'. Stored with each click. */
  placement: string
  className?: string
}

export function AudibleBanner({ placement, className }: AudibleBannerProps) {
  // Server render and first paint use the UK link; swap after hydration for US visitors.
  const [link, setLink] = useState(() => pickAudibleLink(false, ENV))
  useEffect(() => {
    setLink(pickAudibleLink(inUs(), ENV))
  }, [])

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
