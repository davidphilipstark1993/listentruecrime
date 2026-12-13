import type { SupabaseClient } from '@supabase/supabase-js'
import { log } from './log'
import { redact, SourceError, statusForError, type CollectorResult, type SourceRow, type SourceStatus } from './types'

type Reply<T> = PromiseLike<{ data: T | null; error: { message: string; code?: string } | null }>

export async function mustRead<T>(q: Reply<any>): Promise<T> {
  const { data, error } = await q
  if (error) throw new SourceError('database', error.message)
  return data as T
}

export async function mustWrite(q: PromiseLike<{ error: { message: string } | null }>): Promise<void> {
  const { error } = await q
  if (error) throw new SourceError('database', error.message)
}

const PAGE = 1000

/** Reads past PostgREST's 1,000-row cap. `build` must apply a stable order. */
export async function readAll<T>(build: () => any): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += PAGE) {
    const rows = await mustRead<T[]>(build().range(from, from + PAGE - 1))
    out.push(...rows)
    if (rows.length < PAGE) return out
  }
}

/**
 * fetch for the Supabase client. Every write the sync makes is an upsert or a
 * bounded delete, so repeating one after a dropped connection is safe.
 */
export const retryingFetch: typeof fetch = async (input, init) => {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(input, init)
      if ((res.status < 500 && res.status !== 429) || attempt === 4) return res
      log('retry', { source: 'database', attempt, http: res.status })
    } catch (err) {
      if (attempt === 4) throw err
      log('retry', { source: 'database', attempt, kind: 'network' })
    }
    await new Promise(r => setTimeout(r, 500 * 2 ** attempt))
  }
}

async function upsertChunks(db: SupabaseClient, table: string, rows: object[]) {
  for (let i = 0; i < rows.length; i += 500) await mustWrite(db.from(table).upsert(rows.slice(i, i + 500)))
}

/**
 * Upserts a result, then removes rows in the refreshed range that this run did
 * not produce (a page that dropped out, a corrected figure). Writing before
 * pruning means an interrupted run leaves old data behind, never a gap.
 */
export async function saveResult(db: SupabaseClient, source: string, r: CollectorResult, stamp: string): Promise<void> {
  if (r.daily?.length) {
    await upsertChunks(db, 'growth_daily', r.daily.map(d => ({
      source, metric: d.metric, date: d.date, dimension: d.dimension ?? '', value: d.value, synced_at: stamp,
    })))
    if (r.range) {
      const { from, to } = r.range
      const metrics = Array.from(new Set(r.daily.filter(d => d.date >= from && d.date <= to).map(d => d.metric)))
      await mustWrite(db.from('growth_daily').delete()
        .eq('source', source).in('metric', metrics).gte('date', from).lte('date', to).lt('synced_at', stamp))
    }
  }
  if (r.breakdowns?.length) {
    await upsertChunks(db, 'growth_breakdowns', r.breakdowns.map(b => ({ source, ...b, synced_at: stamp })))
    const windows = Array.from(new Set(r.breakdowns.map(b => b.window_key)))
    await mustWrite(db.from('growth_breakdowns').delete().eq('source', source).in('window_key', windows).lt('synced_at', stamp))
  }
}

/** Runs one source in isolation: whatever happens is recorded, and nothing is thrown. */
export async function runSource(
  db: SupabaseClient, source: string, collect: () => Promise<CollectorResult>, now = () => new Date(),
): Promise<SourceStatus> {
  const started = now()
  try {
    const result = await collect()
    await saveResult(db, source, result, started.toISOString())
    const warnings = (result.warnings ?? []).map(redact)
    const status: SourceStatus = warnings.length ? 'partial' : 'ok'
    await mustWrite(db.from('growth_sources').upsert({
      source, status, last_attempt_at: started.toISOString(), last_success_at: now().toISOString(),
      data_from: result.dataFrom ?? null, data_through: result.dataThrough ?? null,
      error_kind: null, error: null, warnings, detail: result.detail ?? {},
    }))
    log('source_synced', { source, status, warnings: warnings.length, ms: now().getTime() - started.getTime() })
    return status
  } catch (err) {
    const status = statusForError(err)
    const kind = err instanceof SourceError ? err.kind : 'unexpected'
    log('source_not_synced', { source, status, kind, http: err instanceof SourceError ? err.httpStatus : undefined })
    // Only health columns are sent, so the last good figures and dates survive.
    const { error } = await db.from('growth_sources').upsert({
      source, status, last_attempt_at: started.toISOString(), error_kind: kind,
      error: redact(err instanceof Error ? err.message : String(err)),
    })
    if (error) log('source_status_not_saved', { source, kind: 'database' })
    return status
  }
}

export async function loadSources(db: SupabaseClient): Promise<SourceRow[]> {
  return mustRead<SourceRow[]>(db.from('growth_sources').select('*').order('source'))
}
