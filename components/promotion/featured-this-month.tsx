import { ArrowRight } from 'lucide-react'
import { AdSlot } from '@/components/ads/ad-slot'
import { TrackedLink } from '@/components/promotion/analytics'
import { createAdminClient } from '@/lib/supabase/admin'
import { introAvailable } from '@/lib/promotion/intro'
import { getPromotionPackage, PROMOTE_PATH } from '@/lib/promotion/packages'
import { featuredSlotPriceCopy } from '@/lib/promotion/featured-slot-copy'
import { cn } from '@/lib/utils'

/**
 * The paid "Featured this month" slot near the top of the busiest pages. It shows the
 * live campaign advert for `placement`; while the slot is unsold it says so and links to
 * the booking page. Always labelled as paid.
 *
 * Empty-slot copy highlights the £29 intro first month while checkout still honours it,
 * and always names £49/month as the standard rate.
 */
async function emptySlotPriceCopy(): Promise<string> {
  const standard = getPromotionPackage('featured')?.price ?? '£49 / month'
  try {
    return featuredSlotPriceCopy(await introAvailable(createAdminClient()), standard)
  } catch {
    // Fall through to the standard rate if the database can't be read.
    return featuredSlotPriceCopy(false, standard)
  }
}

export async function FeaturedThisMonth({ placement, location, className }: { placement: string; location: string; className?: string }) {
  const priceCopy = await emptySlotPriceCopy()
  const href = `${PROMOTE_PATH}?${new URLSearchParams({ utm_source: 'listentruecrime', utm_medium: location, utm_campaign: 'featured_this_month' }).toString()}#packages`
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
            <p className="text-stone text-sm font-medium leading-snug">This slot is open for a podcast</p>
            <p className="text-stone-muted text-xs leading-relaxed mt-1">
              Make a true crime show? {priceCopy} It never affects our reviews, ratings or rankings.
            </p>
          </div>
        }
      />
      <TrackedLink
        href={href}
        event="promote_cta_click"
        params={{ location }}
        className="inline-flex items-center gap-1 min-h-[44px] text-sm text-crimson hover:underline"
      >
        Feature your podcast here <ArrowRight size={14} aria-hidden="true" />
      </TrackedLink>
    </section>
  )
}
