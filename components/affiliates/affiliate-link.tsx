'use client'
import type { ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { sendGAEvent } from '@next/third-parties/google'
import { cn } from '@/lib/utils'
import { getAffiliateProvider } from '@/lib/affiliates/providers'

// Outbound affiliate link. The href is the affiliate URL exactly as
// supplied — a plain <a>, no redirect or cloaking, so the destination is
// visible on hover and the referring page is passed on as normal.
//
// On click it records the event in Google Analytics (the site's existing
// analytics) and posts a small beacon to /api/affiliate-clicks. Neither
// carries personal data, and neither can delay or block navigation.

interface AffiliateLinkProps {
  provider: string
  href: string
  label?: string
  /** Product slug from /admin/affiliates, when the link is for a managed product. */
  product?: string
  /** Where on the page the link sits, e.g. 'article-inline', 'podcast-sidebar'. */
  placement?: string
  /** Marketplace the href belongs to (migration 039). Defaults to the UK link. */
  marketplace?: string
  variant?: 'button' | 'text'
  className?: string
  children?: ReactNode
}

const REPEAT_CLICK_MS = 10_000
let lastClick = { key: '', at: 0 }

/** Global Privacy Control / Do Not Track: leave these visitors out of Google Analytics. */
function analyticsOptedOut(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
  return nav.globalPrivacyControl === true || nav.doNotTrack === '1'
}

function trackAffiliateClick(params: { provider: string; product?: string; placement?: string; marketplace?: string }) {
  const page_path = window.location.pathname
  // A double click is one visit to the store. Held in memory only.
  const key = [page_path, params.provider, params.product, params.placement].join('|')
  if (lastClick.key === key && Date.now() - lastClick.at < REPEAT_CLICK_MS) return
  lastClick = { key, at: Date.now() }
  try {
    if (!analyticsOptedOut()) sendGAEvent('event', 'affiliate_click', {
      affiliate_provider: params.provider,
      affiliate_product: params.product ?? '',
      affiliate_placement: params.placement ?? '',
      affiliate_marketplace: params.marketplace ?? 'uk',
      page_path,
    })
  } catch {
    // Analytics must never break the page
  }
  try {
    const body = JSON.stringify({
      provider: params.provider,
      product_slug: params.product,
      placement: params.placement,
      marketplace: params.marketplace ?? 'uk',
      page_path,
    })
    navigator.sendBeacon?.('/api/affiliate-clicks', new Blob([body], { type: 'application/json' }))
  } catch {
    // Same — tracking is best-effort
  }
}

export function AffiliateLink({ provider, href, label, product, placement, marketplace = 'uk', variant = 'button', className, children }: AffiliateLinkProps) {
  const text = children ?? label ?? getAffiliateProvider(provider)?.defaultLinkText ?? 'View retailer'

  return (
    <a
      href={href}
      target="_blank"
      // sponsored: tells search engines this is a paid link. noopener
      // without noreferrer, so the retailer still sees the referring page.
      rel="sponsored nofollow noopener"
      data-affiliate-provider={provider}
      data-affiliate-marketplace={marketplace}
      onClick={() => trackAffiliateClick({ provider, product, placement, marketplace })}
      className={cn(
        variant === 'button'
          ? 'btn-outline !px-4 !py-2'
          : 'inline-flex items-center gap-1 text-crimson hover:underline font-medium text-sm',
        className
      )}
    >
      {text}
      <ArrowUpRight size={14} aria-hidden="true" className="shrink-0" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}
