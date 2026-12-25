import Link from 'next/link'
import { unstable_cache } from 'next/cache'
import { ArrowRight } from 'lucide-react'
import { categoryLabel, shopEnabled } from '@/lib/shop/config'
import { getAllProducts } from '@/lib/shop/catalogue'
import { formatGBP } from '@/lib/shop/money'
import type { PublicProduct } from '@/lib/shop/types'
import { cn } from '@/lib/utils'
import { ProductImage } from './product-image'

export type ShopStripSource =
  | 'blog'
  | 'podcast'
  | 'podcasts-like'
  | 'best-hub'
  | 'best-of'
  | 'browse'
  | 'category'
  | 'editors-choice'
  | 'documentaries'

interface ContextualShopStripProps {
  source: ShopStripSource
  heading?: string
  className?: string
  /** Classes for an outer wrapper (e.g. page-width padding), rendered only when the strip is. */
  frameClassName?: string
}

// Every article, podcast and hub page renders this strip, so the catalogue is
// read once an hour and shared, rather than queried per page in a build.
const getStripCatalogue = unstable_cache(() => getAllProducts(), ['contextual-shop-strip'], { revalidate: 3600 })

/** Up to three featured products, topped up from the rest of the published range. */
export function pickStripProducts(products: PublicProduct[], limit = 3): PublicProduct[] {
  const featured = products.filter(p => p.isFeatured)
  if (featured.length >= limit) return featured.slice(0, limit)
  return [...featured, ...products.filter(p => !p.isFeatured)].slice(0, limit)
}

export function withShopUtm(href: string, source: ShopStripSource): string {
  const params = new URLSearchParams({ utm_source: 'ltc_site', utm_medium: 'contextual_strip', utm_campaign: source })
  return `${href}${href.includes('?') ? '&' : '?'}${params.toString()}`
}

/**
 * A small LTC Shop strip for content pages. Sits below the main content,
 * never inside it. Renders nothing while the shop is off or empty.
 */
export async function ContextualShopStrip({ source, heading = 'From the LTC Shop', className, frameClassName }: ContextualShopStripProps) {
  if (!shopEnabled()) return null
  const products = pickStripProducts(await getStripCatalogue())
  if (products.length === 0) return null
  const headingId = `shop-strip-${source}`

  const strip = (
    <section
      aria-labelledby={headingId}
      className={cn('not-prose relative overflow-hidden rounded-xl border border-white/[0.06] bg-ink-900', className)}
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,rgba(190,18,60,0.12),transparent_60%)]" />
      <div className="relative p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div>
            <p className="text-2xs font-semibold uppercase tracking-[0.3em] text-crimson">The Shop</p>
            <h2 id={headingId} className="mt-1 font-serif text-lg font-semibold text-stone">{heading}</h2>
          </div>
          <Link
            href={withShopUtm('/shop', source)}
            className="inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-crimson hover:text-crimson/80 transition-colors"
          >
            Browse the LTC Shop <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        <ul className="mt-3 grid grid-cols-3 gap-3">
          {products.map(p => (
            <li key={p.id}>
              <Link href={withShopUtm(`/shop/${p.slug}`, source)} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden rounded-lg border border-white/[0.06] bg-ink-800 transition-all group-hover:border-white/20">
                  <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-105">
                    <ProductImage product={p} sizes="(min-width: 1024px) 14vw, 30vw" />
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-stone">{p.title}</p>
                <p className="text-2xs text-stone-subtle">
                  {categoryLabel(p.category)}
                  {p.fromPricePence != null && <> · From {formatGBP(p.fromPricePence)}</>}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
  return frameClassName ? <div className={frameClassName}>{strip}</div> : strip
}
