export const AD_STATUSES = ['eligible', 'restricted', 'ineligible', 'pending'] as const
export type AdStatus = (typeof AD_STATUSES)[number]

export const AD_STATUS_LABEL: Record<AdStatus, string> = {
  eligible: 'Eligible',
  restricted: 'Restricted',
  ineligible: 'Ineligible',
  pending: 'Pending review',
}

export const AD_STATUS_HELP: Record<AdStatus, string> = {
  eligible: 'AdSense may load on this page.',
  restricted: 'Legitimate journalism on a subject Google restricts. Stays published and indexed; no AdSense.',
  ineligible: 'Too thin, mostly commercial or promotional, or a topic kept away from ads. No AdSense.',
  pending: 'Not assessed yet, or changed since it was. No AdSense until it is.',
}

export interface AdEligibilityRow {
  path: string
  page_type: string
  title: string | null
  status: AdStatus
  reasons: string[]
  content_hash: string | null
  word_count: number | null
  assessed_at: string
  override_status: AdStatus | null
  override_reason: string | null
  override_by: string | null
  override_at: string | null
}
