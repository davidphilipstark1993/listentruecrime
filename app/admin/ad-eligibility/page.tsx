import { EligibilityManager, type EligibilityItem } from '@/components/admin/eligibility-manager'
import { requireAdminPage } from '@/lib/supabase/admin-auth'
import { effectiveStatus } from '@/lib/adsense/eligibility'
import { getInventory, readAll } from '@/lib/adsense/inventory'
import type { AdEligibilityRow } from '@/lib/adsense/types'

export default async function AdEligibilityPage() {
  await requireAdminPage()
  let tableError: string | null = null
  const [pages, rows] = await Promise.all([
    getInventory(),
    readAll<AdEligibilityRow>('ad_eligibility', '*').catch(e => { tableError = String(e.message ?? e); return [] as AdEligibilityRow[] }),
  ])
  const byPath = new Map(rows.map(r => [r.path, r]))
  const items: EligibilityItem[] = pages.map(p => {
    const row = byPath.get(p.path)
    const now = effectiveStatus(p.path, row, p.hash)
    return {
      path: p.path, title: p.title, pageType: p.pageType, words: p.assessment.words,
      status: now.status, reason: now.reason, source: now.source,
      suggested: p.assessment.status, suggestedReason: p.assessment.reasons.join('; '),
      assessedAt: row?.assessed_at ?? null, overrideBy: row?.override_by ?? null,
    }
  })
  return (
    <div className="p-8 max-w-6xl">
      <h1 className="font-serif text-2xl text-stone mb-2">Ad eligibility</h1>
      <p className="text-stone-muted text-sm mb-6 max-w-3xl">
        Which pages may load Google AdSense. This has no effect on whether a page is published or in Google Search.
        Anything not assessed, or edited since, is pending and shows no Google ads.
      </p>
      {tableError && (
        <p className="card p-4 mb-6 text-sm text-amber-300">Could not read the register, so no page is loading ads: {tableError}</p>
      )}
      <EligibilityManager items={items} />
    </div>
  )
}
