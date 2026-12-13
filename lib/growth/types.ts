export type SourceStatus = 'ok' | 'partial' | 'failed' | 'not_configured' | 'unavailable'

export interface DailyRow { metric: string; date: string; dimension?: string; value: number }

export interface BreakdownRow {
  window_key: string; dimension: string; key: string
  period_start: string; period_end: string
  clicks: number; impressions: number; position: number
}

export interface CollectorResult {
  daily?: DailyRow[]
  /** Dates this result fully covers: rows in here that it no longer contains are pruned. */
  range?: { from: string; to: string }
  breakdowns?: BreakdownRow[]
  dataFrom?: string | null
  dataThrough?: string | null
  /** Anything that makes the figures incomplete; turns the status to 'partial'. */
  warnings?: string[]
  detail?: Record<string, unknown>
}

export interface SourceRow {
  source: string
  status: SourceStatus
  last_attempt_at: string
  last_success_at: string | null
  data_from: string | null
  data_through: string | null
  error_kind: string | null
  error: string | null
  warnings: string[]
  detail: Record<string, any>
  alerted_key: string | null
  alerted_at: string | null
}

/** A failure with a known meaning. `unavailable` = no permitted feed exists; never alerts. */
export class SourceError extends Error {
  constructor(
    public kind: 'not_configured' | 'unavailable' | 'permission' | 'rate_limited' | 'http' | 'network' | 'database' | 'invalid_response',
    message: string,
    public httpStatus?: number,
  ) {
    super(message)
    this.name = 'SourceError'
  }
}

export function statusForError(err: unknown): SourceStatus {
  if (err instanceof SourceError && (err.kind === 'not_configured' || err.kind === 'unavailable')) return err.kind
  return 'failed'
}

/** Strip anything address- or credential-shaped before text reaches the database. */
export function redact(text: string): string {
  return text
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]')
    .replace(/\b(Bearer\s+)\S+/gi, '$1[secret]')
    .replace(/\b(SG\.|sk_|rk_|whsec_|re_|ya29\.|eyJ)[A-Za-z0-9._-]+/g, '[secret]')
    .replace(/-----BEGIN[\s\S]*?(-----END[^-]*-----|$)/g, '[secret]')
    .slice(0, 500)
}
