import { ArrowRight } from 'lucide-react'
import { TrackedLink } from '@/components/promotion/analytics'
import { createAdminClient } from '@/lib/supabase/admin'
import { introAvailable } from '@/lib/promotion/intro'
import { PROMOTE_PATH } from '@/lib/promotion/packages'
import { cn } from '@/lib/utils'

// ListenTrueCrime's own "Promote your podcast" banner. It is the fallback for the
// homepage_promo, podcast_review and article ad slots: <AdSlot> shows it only when
// no active paid advert is returned for the placement, so a sponsor booked in
// /admin/ads always takes the slot without a code change.
//
// Text only (no image), so it has a fixed shape and causes no layout shift.

/** The intro price is only mentioned while checkout still honours it. */
async function priceLine(): Promise<string> {
  try {
    if (await introAvailable(createAdminClient())) return 'Featured Podcast slots from £29 intro first month'
  } catch {
    // Fall through to the standard price.
  }
  return 'Featured Podcast slots from £49 a month'
}

/** `stacked` keeps the button under the text at every width, for narrow columns such as a sidebar. */
export async function PromotePodcastBanner({ location, className, stacked = false }: { location: string; className?: string; stacked?: boolean }) {
  const featured = await priceLine()
  const href = `${PROMOTE_PATH}?${new URLSearchParams({ utm_source: 'listentruecrime', utm_medium: location, utm_campaign: 'self_promo_banner' }).toString()}`
  return (
    <aside aria-label="Promote your podcast on ListenTrueCrime" className={className}>
      <div className="relative overflow-hidden rounded-xl border border-crimson/20 bg-ink-800 p-5 sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(190,18,60,0.12),transparent_60%)]" />
        <div className={cn('relative flex flex-col gap-4', !stacked && 'sm:flex-row sm:items-center sm:gap-6')}>
          <div className="min-w-0 flex-1">
            <p className="text-2xs text-crimson font-semibold uppercase tracking-widest mb-2">For true crime podcasters &amp; brands</p>
            <p className={cn('font-serif text-lg text-stone leading-snug mb-2', !stacked && 'sm:text-xl')}>
              Reach 4,300+ monthly true crime listeners actively hunting for their next binge
            </p>
            <p className="text-stone-muted text-xs sm:text-sm leading-relaxed">
              {featured} · Sunday Newsletter (51.6% open rate) · Site-Wide Sponsorships
            </p>
          </div>
          <TrackedLink
            href={href}
            event="promote_cta_click"
            params={{ location: `self_promo_${location}` }}
            className={cn('btn-primary shrink-0 justify-center px-5 py-3 w-full', !stacked && 'sm:w-auto')}
          >
            Promote your podcast <ArrowRight size={14} aria-hidden="true" />
          </TrackedLink>
        </div>
      </div>
    </aside>
  )
}
