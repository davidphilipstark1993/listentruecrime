// A tiny in-memory stand-in for the parts of supabase-js the shop uses, so the
// order lifecycle (idempotency, compare-and-swap claims) can be tested without a
// database. Supports: insert / upsert / update / delete / select with
// eq, neq, is, in, not, lt, lte, or (simple), order, limit, single, maybeSingle
// and count-only selects.

type Row = Record<string, any>
type Filter = (r: Row) => boolean

const UNIQUE: Record<string, string[][]> = {
  shop_orders: [['stripe_checkout_session_id'], ['printify_order_id'], ['order_number']],
  shop_webhook_events: [['provider', 'event_id']],
  shop_shipments: [['order_id', 'tracking_number']],
  // Referrals + discounts (migration 023)
  newsletter_subscribers: [['email'], ['referral_code']],
  referrals: [['referred_id']],
  discount_campaigns: [['prefix']],
  discount_codes: [['code'], ['owner_subscriber_id', 'campaign_id', 'reward_tier']],
  // Growth reporting (migration 043)
  growth_sources: [['source']],
  growth_daily: [['source', 'metric', 'date', 'dimension']],
  growth_breakdowns: [['source', 'window_key', 'dimension', 'key']],
  growth_weekly: [['week_start']],
  // Revenue operations (migration 053)
  promotion_payments: [['external_id']],
  stripe_events: [['event_id']],
  contact_suppressions: [['email']],
  report_deliveries: [['report_key']],
  ops_tokens: [['token_hash']],
}

const REF_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
/** Deterministic stand-in for the database default generate_referral_code(). */
function fakeReferralCode(n: number): string {
  let out = ''
  let x = n
  for (let i = 0; i < 6; i++) { out = REF_ALPHABET[x % REF_ALPHABET.length] + out; x = Math.floor(x / REF_ALPHABET.length) }
  return out
}

export function createFakeDb() {
  const tables: Record<string, Row[]> = {}
  let idCounter = 0
  let orderSeq = 10000
  const table = (n: string) => (tables[n] ??= [])

  function violatesUnique(name: string, rows: Row[], candidate: Row, ignore?: Row) {
    return (UNIQUE[name] ?? []).some(cols =>
      cols.every(c => candidate[c] != null) &&
      rows.some(r => r !== ignore && cols.every(c => r[c] === candidate[c])))
  }

  function builder(name: string) {
    const filters: Filter[] = []
    let op: 'select' | 'insert' | 'update' | 'delete' | 'upsert' = 'select'
    let payload: any = null
    let onConflict: string | undefined
    let wantRows = false
    let countOnly = false
    let limitN: number | undefined
    let rangeN: [number, number] | undefined
    let orderBy: { col: string; asc: boolean } | undefined

    const run = (): { data: any; error: any } => {
      const rows = table(name)
      if (op === 'insert' || op === 'upsert') {
        const list: Row[] = Array.isArray(payload) ? payload : [payload]
        const out: Row[] = []
        for (const item of list) {
          const row: Row = { id: `id_${++idCounter}`, created_at: new Date().toISOString(), ...item }
          if (name === 'shop_orders') {
            row.order_number ??= `LTC-${++orderSeq}`
            row.payment_status ??= 'pending'; row.fulfilment_status ??= 'awaiting_payment'
            row.fulfilment_attempts ??= 0; row.refunded_pence ??= 0; row.currency ??= 'gbp'
            row.printify_order_id ??= null; row.confirmation_email_sent_at ??= null
            row.stripe_checkout_session_id ??= null; row.printify_sent_to_production_at ??= null
          }
          if (name === 'shop_shipments') { row.email_sent_at ??= null }
          // Column defaults from migration 023.
          if (name === 'shop_orders') {
            row.discount_pence ??= 0; row.discount_released_at ??= null; row.discount_code_id ??= null
            row.discount_code ??= null; row.discount_campaign_id ??= null; row.discount_campaign_prefix ??= null; row.discount_percent ??= null
          }
          if (name === 'newsletter_subscribers') {
            row.status ??= 'active'; row.referral_code ??= fakeReferralCode(++idCounter)
          }
          if (name === 'referrals') { row.status ??= 'pending'; row.confirmed_at ??= null }
          if (name === 'discount_campaigns') {
            row.is_active ??= true; row.starts_at ??= null; row.expires_at ??= null; row.code_valid_days ??= null; row.max_uses_per_code ??= null; row.notes ??= null
          }
          if (name === 'discount_codes') {
            row.use_count ??= 0; row.is_active ??= true; row.max_uses ??= null; row.starts_at ??= null
            row.owner_subscriber_id ??= null; row.reward_tier ??= null; row.email_sent_at ??= null
          }
          if (violatesUnique(name, rows, row)) {
            // Like PostgREST, an upsert without onConflict merges on the primary key.
            const target = onConflict ?? (name.startsWith('growth_') ? UNIQUE[name][0].join(',') : undefined)
            if (op === 'upsert' && target) {
              const cols = target.split(',')
              const existing = rows.find(r => cols.every(c => r[c] === row[c]))
              if (existing) { Object.assign(existing, item); out.push(existing); continue }
            }
            return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } }
          }
          rows.push(row); out.push(row)
        }
        return { data: out, error: null }
      }
      let matched = rows.filter(r => filters.every(f => f(r)))
      if (op === 'update') {
        // Single-threaded JS makes this atomic, like Postgres' row-level UPDATE ... WHERE.
        for (const r of matched) {
          const next = { ...r, ...payload }
          if (violatesUnique(name, rows, next, r)) return { data: null, error: { code: '23505', message: 'duplicate key' } }
          Object.assign(r, payload)
        }
        return { data: matched, error: null }
      }
      if (op === 'delete') {
        tables[name] = rows.filter(r => !matched.includes(r))
        return { data: matched, error: null }
      }
      if (orderBy) matched = [...matched].sort((a, b) => (a[orderBy!.col] > b[orderBy!.col] ? 1 : -1) * (orderBy!.asc ? 1 : -1))
      if (rangeN) matched = matched.slice(rangeN[0], rangeN[1] + 1)
      if (limitN != null) matched = matched.slice(0, limitN)
      return { data: matched, error: null }
    }

    const q: any = {
      select(_cols?: string, o?: { count?: string; head?: boolean }) { wantRows = true; if (o?.count) countOnly = Boolean(o.head); return q },
      insert(p: any) { op = 'insert'; payload = p; return q },
      upsert(p: any, o?: { onConflict?: string }) { op = 'upsert'; payload = p; onConflict = o?.onConflict; return q },
      update(p: any) { op = 'update'; payload = p; return q },
      delete() { op = 'delete'; return q },
      eq(c: string, v: any) { filters.push(r => r[c] === v); return q },
      neq(c: string, v: any) { filters.push(r => r[c] !== v); return q },
      is(c: string, v: any) { filters.push(r => (r[c] ?? null) === v); return q },
      in(c: string, v: any[]) { filters.push(r => v.includes(r[c])); return q },
      not(c: string, o: string, v: any) { filters.push(r => (o === 'is' ? (r[c] ?? null) !== v : !String(v).replace(/[()]/g, '').split(',').includes(r[c]))); return q },
      like(c: string, v: string) { filters.push(r => typeof r[c] === 'string' && r[c].startsWith(v.replace(/%$/, ''))); return q }, // prefix patterns only
      gt(c: string, v: any) { filters.push(r => r[c] != null && r[c] > v); return q },
      gte(c: string, v: any) { filters.push(r => r[c] != null && r[c] >= v); return q },
      lt(c: string, v: any) { filters.push(r => r[c] != null && r[c] < v); return q },
      lte(c: string, v: any) { filters.push(r => r[c] != null && r[c] <= v); return q },
      // PostgREST or=(a.op.v,b.op.v): just is / eq / lt / lte / gt / gte, enough for the shop queries
      or(expr: string) {
        const parts = expr.split(',').map(p => {
          const [c, o, ...rest] = p.split('.')
          const raw = rest.join('.').replace(/^"|"$/g, '')
          const v = raw === 'null' ? null : raw
          return (r: any) => {
            const x = r[c] ?? null
            switch (o) {
              case 'is': return x === v
              case 'eq': return String(x) === v
              case 'lt': return x != null && x < (v as string)
              case 'lte': return x != null && x <= (v as string)
              case 'gt': return x != null && x > (v as string)
              case 'gte': return x != null && x >= (v as string)
              default: throw new Error(`fake or(): unsupported operator ${o}`)
            }
          }
        })
        filters.push(r => parts.some(f => f(r)))
        return q
      },
      order(col: string, o?: { ascending?: boolean }) { orderBy = { col, asc: o?.ascending ?? true }; return q },
      limit(n: number) { limitN = n; return q },
      range(from: number, to: number) { rangeN = [from, to]; return q },
      single() { const r = run(); return Promise.resolve({ data: r.data?.[0] ? { ...r.data[0] } : null, error: r.error ?? (r.data?.[0] ? null : { message: 'not found' }) }) },
      maybeSingle() { const r = run(); return Promise.resolve({ data: r.data?.[0] ? { ...r.data[0] } : null, error: r.error }) },
      then(resolve: any, reject: any) {
        const r = run()
        // supabase-js returns rows for insert/update only when .select() was chained
        // Rows are copied so callers never hold live references into the "database".
        const copy = (d: any) => (Array.isArray(d) ? d.map(x => ({ ...x })) : d)
        if (countOnly) return Promise.resolve({ data: null, count: r.data?.length ?? 0, error: r.error }).then(resolve, reject)
        const shaped = (op === 'select' || wantRows) ? { data: copy(r.data), error: r.error } : { data: null, error: r.error }
        return Promise.resolve(shaped).then(resolve, reject)
      },
    }
    return q
  }

  return { tables, client: { from: (n: string) => builder(n) } }
}
