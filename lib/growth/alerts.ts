import type { SourceRow } from './types'
import { SOURCE_LABELS } from './labels'

const REPEAT_MS = 7 * 24 * 60 * 60 * 1000

/** Identifies the problem itself, so the same one is not emailed every day. */
export function alertKey(s: Pick<SourceRow, 'status' | 'error_kind'>): string | null {
  return s.status === 'failed' || s.status === 'not_configured' ? `${s.status}:${s.error_kind}` : null
}

/** New problem → alert. Still failing a week later → remind. Missing access → once only. */
export function needsAlert(s: SourceRow, now: Date): boolean {
  const key = alertKey(s)
  if (!key) return false
  if (key !== s.alerted_key) return true
  return s.status === 'failed' && (!s.alerted_at || now.getTime() - Date.parse(s.alerted_at) >= REPEAT_MS)
}

export function alertEmail(rows: SourceRow[]): { subject: string; text: string } {
  const failed = rows.filter(r => r.status === 'failed').length
  return {
    subject: failed ? `Growth report: ${failed} sync${failed > 1 ? 's' : ''} failing` : 'Growth report: access needed',
    text: [
      ...rows.map(r => [
        `${SOURCE_LABELS[r.source] ?? r.source} — ${r.status === 'failed' ? 'failed' : 'needs access'}`,
        `  ${r.error ?? 'No detail recorded'}`,
        `  Last successful sync: ${r.last_success_at ?? 'never'}`,
      ].join('\n')),
      'Details: https://listentruecrime.com/admin/growth',
      'You get this once per problem, with a weekly reminder while a sync keeps failing.',
    ].join('\n\n'),
  }
}
