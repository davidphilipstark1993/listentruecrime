import { createAdminClient } from '@/lib/supabase/admin'
import { adsAllowed, effectiveStatus } from './eligibility'
import { isNeverAdsPath } from './routes'
import type { AdEligibilityRow } from './types'

/** Keyed to the deployment, because Next's fetch cache outlives one (see lib/affiliates/queries.ts). */
function freshClient() {
  const deployment = process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || 'local'
  return createAdminClient({ headers: { 'x-ltc-deployment': deployment } })
}

/** May this page load Google ads? Any error, including a missing table, means no. */
export async function pageMayLoadAds(path: string, currentHash: string): Promise<boolean> {
  if (isNeverAdsPath(path)) return false
  try {
    const { data, error } = await freshClient()
      .from('ad_eligibility')
      .select('status, reasons, content_hash, override_status, override_reason')
      .eq('path', path)
      .maybeSingle()
    if (error) {
      console.error(`ad_eligibility(${path}):`, error.message)
      return false
    }
    return adsAllowed(effectiveStatus(path, data as AdEligibilityRow | null, currentHash).status)
  } catch (e) {
    console.error(`ad_eligibility(${path}):`, e)
    return false
  }
}
