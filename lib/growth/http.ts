import { log } from './log'
import { SourceError } from './types'

export interface RetryOptions { source: string; attempts?: number; baseMs?: number; timeoutMs?: number }

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

/**
 * fetch with a timeout, retrying network errors, 429 and 5xx with exponential
 * backoff and jitter (Retry-After honoured, capped at 60 s). Other 4xx are
 * permanent and fail at once. All calls made through this are idempotent.
 */
export async function fetchRetry(url: string, init: RequestInit, opts: RetryOptions): Promise<Response> {
  const { source, attempts = 4, baseMs = 1000, timeoutMs = 30_000 } = opts
  let last: SourceError | undefined
  for (let attempt = 1; attempt <= attempts; attempt++) {
    let retryAfter = 0
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) })
      if (res.ok) return res
      const body = (await res.text().catch(() => '')).slice(0, 400)
      if (res.status === 429 || res.status >= 500) {
        last = new SourceError(res.status === 429 ? 'rate_limited' : 'http', `HTTP ${res.status}: ${body}`, res.status)
        retryAfter = Number(res.headers.get('retry-after')) * 1000 || 0
      } else {
        throw new SourceError(res.status === 401 || res.status === 403 ? 'permission' : 'http', `HTTP ${res.status}: ${body}`, res.status)
      }
    } catch (err) {
      if (err instanceof SourceError) throw err
      last = new SourceError('network', err instanceof Error ? err.message : String(err))
    }
    if (attempt < attempts) {
      const wait = Math.min(60_000, Math.max(retryAfter, baseMs * 2 ** (attempt - 1) * (1 + Math.random() / 4)))
      log('retry', { source, attempt, kind: last.kind, http: last.httpStatus, wait_ms: Math.round(wait) })
      await sleep(wait)
    }
  }
  throw last!
}

export async function fetchJson<T>(url: string, init: RequestInit, opts: RetryOptions): Promise<T> {
  const res = await fetchRetry(url, init, opts)
  try {
    return await res.json() as T
  } catch {
    throw new SourceError('invalid_response', 'The response was not valid JSON')
  }
}
