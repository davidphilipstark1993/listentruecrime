import type { AdEligibilityRow, AdStatus } from './types'
import { isNeverAdsPath } from './routes'

export interface EffectiveStatus {
  status: AdStatus
  reason: string
  source: 'route rule' | 'override' | 'assessment' | 'default'
}

type RowForStatus = Pick<AdEligibilityRow, 'status' | 'reasons' | 'content_hash' | 'override_status' | 'override_reason'>

/**
 * The single rule for whether a page may load Google ads. Fails closed at every step.
 *
 *  1. a path on the never list is ineligible, override or not;
 *  2. an admin override wins next;
 *  3. no assessment on record means pending;
 *  4. text that has changed since it was assessed means pending again;
 *  5. otherwise the recorded assessment stands.
 */
export function effectiveStatus(path: string, row: RowForStatus | null | undefined, currentHash?: string): EffectiveStatus {
  if (isNeverAdsPath(path)) return { status: 'ineligible', reason: 'This type of page never carries Google ads', source: 'route rule' }
  if (!row) return { status: 'pending', reason: 'Not assessed yet', source: 'default' }
  if (row.override_status) return { status: row.override_status, reason: row.override_reason ?? '', source: 'override' }
  if (currentHash && row.content_hash !== currentHash) {
    return { status: 'pending', reason: 'Content has changed since it was assessed', source: 'default' }
  }
  return { status: row.status, reason: row.reasons.join('; '), source: 'assessment' }
}

/** Only "eligible" loads ad code. Restricted pages could run limited ads under Google's rules; we choose not to. */
export const adsAllowed = (s: AdStatus) => s === 'eligible'
