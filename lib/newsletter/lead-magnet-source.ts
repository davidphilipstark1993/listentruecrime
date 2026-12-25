// Forms whose copy promises the Top 10 list. Their signups must get the Top 10
// email whichever provider sends it (see activate.ts). A new form that makes
// the promise needs a source matched here.
//   exit_intent              components/newsletter/exit-intent.tsx
//   lead_magnet              NewsletterLeadMagnet's default
//   best_page_lead_magnet    /best-true-crime-podcasts
//   category_lead_<slug>     /category/[slug]
//   browse_bottom            /browse
export function promisesTop10(source: unknown): boolean {
  return typeof source === 'string' && /^(exit_intent|(.+_)?lead_magnet|category_lead_.+|browse_bottom)$/.test(source)
}

/** source_detail value for someone who first signed up elsewhere, then asked for the list before confirming. */
export const TOP10_REQUESTED = 'top10_requested'

/** Whether this subscriber was promised the Top 10 by any form they used. */
export function wantsTop10(sub: { source?: string | null; source_detail?: string | null } | null | undefined): boolean {
  return promisesTop10(sub?.source) || sub?.source_detail === TOP10_REQUESTED
}
