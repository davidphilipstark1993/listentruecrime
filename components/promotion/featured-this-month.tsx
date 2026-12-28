import { ArrowRight } from 'lucide-react'
import { AdSlot } from '@/components/ads/ad-slot'
import { TrackedLink } from '@/components/promotion/analytics'
import { getPromotionPackage, PROMOTE_PATH } from '@/lib/promotion/packages'
import { cn } from '@/lib/utils'

/**
 * The paid "Featured this month" slot near the top of the busiest pages. It shows the
 * live campaign advert for `placement`; while the slot is unsold it invites
 * bookings and links to the booking page. Always labelled as paid.
 */
export function FeaturedThisMonth({ placement, location, className }: { placement: string; location: string; className?: string }) {
  const price = getPromotionPackage('featured')?.price
  return (
    <section aria-label="Featured this month (paid placement)" className={cn('text-left', className)}>
      <div className="flex items-center gap-2 mb-3">
        <h2 className="text-2xs text-crimson font-semibold uppercase tracking-widest">Featured this month</h2>
        <span className="text-2xs font-semibold uppercase tracking-wide bg-white/10 text-stone px-2 py-0.5 rounded-full">Ad · Paid placement</span>
      </div>
      <AdSlot
        placement={placement}
        fallback={
          <div className="card p-5">
            <p className="text-stone text-sm font-medium leading-snug">Feature your true crime podcast or brand</p>
            <p className="text-stone-muted text-xs leading-relaxed mt-1">
              Make a true crime show? Book a paid, clearly labelled feature{price ? ` for ${price}` : ''}. Brands can ask about sponsorship. It never affects our reviews, ratings or rankings.
            </p>
          </div>
        }
      />
      <TrackedLink
        href={`${PROMOTE_PATH}?${new URLSearchParams({ utm_source: 'listentruecrime', utm_medium: location, utm_campaign: 'featured_this_month' }).toString()}`}
        event="promote_cta_click"
        params={{ location }}
        className="inline-flex items-center gap-1 min-h-[44px] text-sm text-crimson hover:underline"
      >
        Feature your podcast here <ArrowRight size={14} aria-hidden="true" />
      </TrackedLink>
    </section>
  )
}
