'use client'
import { useEffect, useState, type ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { trackEvent } from '@/lib/consent/client'
import { cn } from '@/lib/utils'
import { getAffiliateProvider, isUsTimeZone, resolveUsAmazonUrl } from '@/lib/affiliates/providers'

// Outbound affiliate link. The href is the affiliate URL exactly as
// supplied — a plain <a>, no redirect or cloaking, so the destination is
// visible on hover and the referring page is passed on as normal.
//
// On click it records the event in Google Analytics (the site's existing
// analytics) and posts a small beacon to /api/affiliate-clicks. Neither
// carries personal data, and neither can delay or block navigation.
//
// Statically cached pages (articles) are rendered once for everyone with
// the UK link, so the server can't know the visitor's country. After
// hydration, a UK Amazon link is swapped for an Amazon.com URL when the
// browser's time zone is a US one and an Amazon.com tag is configured
// (NEXT_PUBLIC_AMAZON_US_TAG). The US URL is a stored US ASIN when one
// exists, otherwise a tagged amazon.com search — never the UK ASIN.

/** The Amazon.com link to serve this browser instead of `href`, if any. Never throws. */
function usLinkForBrowser(
  provider: string,
  href: string,
  marketplace: string,
  usHref?: string | null,
  title?: string | null,
  creator?: string | null,
): string | null {
  if ((provider !== 'amazon' && provider !== 'audible') || marketplace !== 'uk') return null
  const tag = process.env.NEXT_PUBLIC_AMAZON_US_TAG
  try {
    if (!isUsTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone)) return null
  } catch {
    return null
  }
  if (usHref) return usHref
  return resolveUsAmazonUrl({
    ukUrl: href,
    usTag: tag?.trim().replace(/^"+|"+$/g, ''),
    title,
    creator,
  })
}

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
  /** Precomputed Amazon.com URL for US visitors (stored ASIN or tagged search). */
  usHref?: string | null
  /** Product title, used to build a US search fallback when usHref is missing. */
  title?: string | null
  /** Author or creator, used with title for the US search fallback. */
  creator?: string | null
  variant?: 'button' | 'text'
  className?: string
  children?: ReactNode
}

const REPEAT_CLICK_MS = 10_000
let lastClick = { key: '', at: 0 }

function trackAffiliateClick(params: { provider: string; product?: string; placement?: string; marketplace?: string }) {
  const page_path = window.location.pathname
  // A double click is one visit to the store. Held in memory only.
  const key = [page_path, params.provider, params.product, params.placement].join('|')
  if (lastClick.key === key && Date.now() - lastClick.at < REPEAT_CLICK_MS) return
  lastClick = { key, at: Date.now() }
  try {
    trackEvent('affiliate_click', {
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

export function AffiliateLink({
  provider, href, label, product, placement, marketplace = 'uk', usHref, title, creator,
  variant = 'button', className, children,
}: AffiliateLinkProps) {
  const text = children ?? label ?? getAffiliateProvider(provider)?.defaultLinkText ?? 'View retailer'
  // Server render and first client render use the given link, so hydration matches.
  const [link, setLink] = useState({ href, marketplace })
  useEffect(() => {
    const us = usLinkForBrowser(provider, href, marketplace, usHref, title, creator)
    setLink(us ? { href: us, marketplace: 'us' } : { href, marketplace })
  }, [provider, href, marketplace, usHref, title, creator])

  return (
    <a
      href={link.href}
      target="_blank"
      // sponsored: tells search engines this is a paid link. noopener
      // without noreferrer, so the retailer still sees the referring page.
      rel="sponsored nofollow noopener"
      data-affiliate-provider={provider}
      data-affiliate-marketplace={link.marketplace}
      onClick={() => trackAffiliateClick({ provider, product, placement, marketplace: link.marketplace })}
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
