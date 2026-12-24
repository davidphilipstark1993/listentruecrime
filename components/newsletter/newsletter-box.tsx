import { NewsletterForm } from '@/components/newsletter/newsletter-form'
import { cn } from '@/lib/utils'

// Inline signup copy for blog posts, /best-true-crime-podcasts and podcast pages.
// Describes the issue as it is actually sent (five podcasts every Sunday); keep
// it in step with lib/newsletter/render.ts. Figures are the verified media-kit
// numbers also used on /promote-your-podcast: update both together.
export const NEWSLETTER_BOX_DEFAULTS = {
  headline: 'Get our Sunday true crime picks',
  body: 'Five hand-picked, bingeable true crime podcasts every Sunday. Read by 200+ fans (51.6% open rate). Free, unsubscribe any time.',
  button: "Get this Sunday's five",
}

interface NewsletterBoxProps {
  source: string
  headline?: string
  body?: string
  button?: string
  className?: string
}

/**
 * Newsletter signup box for the middle of a page. An <aside> with a plain
 * paragraph as its title, so it doesn't become a section of the article.
 */
export function NewsletterBox({
  source,
  headline = NEWSLETTER_BOX_DEFAULTS.headline,
  body = NEWSLETTER_BOX_DEFAULTS.body,
  button = NEWSLETTER_BOX_DEFAULTS.button,
  className,
}: NewsletterBoxProps) {
  return (
    <aside aria-label="Newsletter signup" className={cn('not-prose rounded-xl border border-crimson/20 bg-crimson/[0.04] p-5 sm:p-6', className)}>
      <p className="text-2xs font-semibold uppercase tracking-widest text-crimson mb-2">Newsletter</p>
      <p className="text-lg font-serif font-semibold leading-snug text-stone mb-1">{headline}</p>
      <p className="text-sm leading-relaxed text-stone-muted mb-4">{body}</p>
      <NewsletterForm source={source} buttonLabel={button} />
    </aside>
  )
}
