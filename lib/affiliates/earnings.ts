// Amazon Associates earnings-report CSV import.
//
// The only earnings figures LTC ever shows are ACTUALS imported from
// the official Associates reports downloaded from Associates Central.
// Nothing here estimates commissions, and no estimate may be presented
// as earnings anywhere in the admin.
//
// Report layouts vary by marketplace and over time, so columns are
// mapped flexibly by header name and anything unmapped is reported
// back to the admin instead of being silently dropped. Rows carry a
// dedupe key built from their natural key, so re-importing the same
// file updates rows in place rather than double-counting, and a
// restated report replaces the earlier figures.

export interface EarningsRow {
  report_date: string // ISO yyyy-mm-dd
  marketplace: string
  tracking_id: string | null
  asin: string | null
  product_title: string | null
  clicks: number
  ordered_items: number
  shipped_items: number
  revenue: number
  earnings: number
  currency: string
  dedupe_key: string
}

export interface EarningsParseResult {
  rows: EarningsRow[]
  /** Header names from the file that were not mapped to a field. */
  unmappedColumns: string[]
  /** Human-readable problems, e.g. rows skipped for a bad date. */
  errors: string[]
  skippedRows: number
}

const MARKETPLACE_CURRENCY: Record<string, string> = {
  uk: 'GBP',
  us: 'USD',
  ca: 'CAD',
  au: 'AUD',
  ie: 'EUR',
}

// Header aliases, compared after normalising (lowercase, alphanumerics
// only). First match wins, so list the most specific names first.
const COLUMN_ALIASES: Record<string, string[]> = {
  report_date: ['date', 'reportdate', 'day', 'orderdate', 'shippeddate'],
  tracking_id: ['trackingid', 'trackingcode', 'storeid', 'tag'],
  asin: ['asin', 'isbn', 'productid'],
  product_title: ['producttitle', 'title', 'productname', 'name', 'itemname'],
  clicks: ['clicks', 'totalclicks'],
  ordered_items: ['ordereditems', 'itemsordered', 'orders', 'ordereditemcount'],
  shipped_items: ['shippeditems', 'itemsshipped', 'shippeditemcount'],
  revenue: [
    'shippeditemsrevenue',
    'productrevenue',
    'revenue',
    'ordereditemsrevenue',
    'totalsales',
    'sales',
  ],
  earnings: [
    'totalearnings',
    'earnings',
    'advertisingfees',
    'totaladvertisingfees',
    'fees',
    'commission',
    'totalcommission',
  ],
  currency: ['currency', 'currencycode'],
}

function normaliseHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '')
}

/** Minimal RFC 4180 CSV parser: quotes, escaped quotes, CRLF, BOM. */
export function parseCsv(text: string): string[][] {
  const input = text.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++
      row.push(field)
      field = ''
      rows.push(row)
      row = []
    } else {
      field += ch
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter(r => r.some(cell => cell.trim() !== ''))
}

/** "£1,234.56", "$0.00", "(12.30)", "7" → number. Blank/garbage → 0. */
export function parseReportNumber(raw: string | undefined): number {
  if (!raw) return 0
  let s = raw.trim()
  if (s === '' || s === '-' || s === '—') return 0
  const negative = /^\(.*\)$/.test(s)
  s = s.replace(/[£$€,\s%()]/g, '')
  const n = Number(s)
  if (!Number.isFinite(n)) return 0
  return negative ? -n : n
}

/**
 * Report dates arrive as ISO (2026-12-01), UK (01/12/2026), US
 * (12/01/2026) or written out (1 Dec 2026 / Dec 1, 2026). Slash dates
 * are read day-first except for the US marketplace, unless a part
 * over 12 settles it. Returns ISO yyyy-mm-dd or null.
 */
export function parseReportDate(raw: string | undefined, marketplace: string): string | null {
  if (!raw) return null
  const s = raw.trim()
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`
  const slash = s.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/)
  if (slash) {
    let [, a, b, year] = slash
    let day = Number(a)
    let month = Number(b)
    if (day <= 12 && month > 12) {
      // Must be month-first.
      ;[day, month] = [month, day]
    } else if (marketplace === 'us' && day <= 12 && month <= 12) {
      ;[day, month] = [month, day]
    }
    if (month < 1 || month > 12 || day < 1 || day > 31) return null
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  }
  const parsed = new Date(s)
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10)
  }
  return null
}

/**
 * Natural key for a report line. Measures (clicks, items, money) are
 * deliberately excluded: re-importing the same file, or a restated
 * report with corrected figures, updates the existing row instead of
 * adding a second one.
 */
export function earningsDedupeKey(row: Omit<EarningsRow, 'dedupe_key'>): string {
  return [
    row.report_date,
    row.marketplace,
    row.tracking_id ?? '',
    row.asin ?? '',
    (row.product_title ?? '').trim().toLowerCase(),
    row.currency,
  ].join('|')
}

/** Collapse rows sharing a dedupe key; the last occurrence wins. */
export function dedupeEarningsRows(rows: EarningsRow[]): EarningsRow[] {
  const byKey = new Map<string, EarningsRow>()
  for (const row of rows) byKey.set(row.dedupe_key, row)
  return Array.from(byKey.values())
}

export function parseEarningsCsv(
  text: string,
  options: { marketplace: string },
): EarningsParseResult {
  const marketplace = options.marketplace
  const table = parseCsv(text)
  if (table.length === 0) {
    return { rows: [], unmappedColumns: [], errors: ['The file is empty.'], skippedRows: 0 }
  }

  // Amazon exports sometimes carry preamble lines above the real
  // header. The header is the first row that contains a date column.
  const dateAliases = COLUMN_ALIASES.report_date
  const headerIndex = table.findIndex(r => r.some(cell => dateAliases.includes(normaliseHeader(cell))))
  if (headerIndex === -1) {
    return {
      rows: [],
      unmappedColumns: table[0].map(h => h.trim()).filter(Boolean),
      errors: ['No date column found — this does not look like an Associates earnings report.'],
      skippedRows: 0,
    }
  }

  const headers = table[headerIndex].map(h => h.trim())
  const fieldByColumn = new Map<number, string>()
  const claimed = new Set<string>()
  headers.forEach((header, index) => {
    const normalised = normaliseHeader(header)
    for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
      if (!claimed.has(field) && aliases.includes(normalised)) {
        fieldByColumn.set(index, field)
        claimed.add(field)
        break
      }
    }
  })
  const unmappedColumns = headers.filter((h, i) => h !== '' && !fieldByColumn.has(i))

  const rows: EarningsRow[] = []
  const errors: string[] = []
  let skippedRows = 0

  for (const cells of table.slice(headerIndex + 1)) {
    const value: Record<string, string> = {}
    fieldByColumn.forEach((field, index) => {
      value[field] = (cells[index] ?? '').trim()
    })
    // Totals / footer rows have no real date.
    if (!value.report_date || /total/i.test(value.report_date)) {
      skippedRows++
      continue
    }
    const reportDate = parseReportDate(value.report_date, marketplace)
    if (!reportDate) {
      skippedRows++
      if (errors.length < 5) errors.push(`Skipped a row with an unreadable date: "${value.report_date}"`)
      continue
    }
    const base: Omit<EarningsRow, 'dedupe_key'> = {
      report_date: reportDate,
      marketplace,
      tracking_id: value.tracking_id || null,
      asin: value.asin ? value.asin.toUpperCase() : null,
      product_title: value.product_title || null,
      clicks: Math.round(parseReportNumber(value.clicks)),
      ordered_items: Math.round(parseReportNumber(value.ordered_items)),
      shipped_items: Math.round(parseReportNumber(value.shipped_items)),
      revenue: parseReportNumber(value.revenue),
      earnings: parseReportNumber(value.earnings),
      currency: (value.currency || MARKETPLACE_CURRENCY[marketplace] || 'GBP').toUpperCase(),
    }
    rows.push({ ...base, dedupe_key: earningsDedupeKey(base) })
  }

  return { rows: dedupeEarningsRows(rows), unmappedColumns, errors, skippedRows }
}

export interface EarningsTotals {
  currency: string
  clicks: number
  ordered_items: number
  shipped_items: number
  revenue: number
  earnings: number
}

/**
 * Totals grouped by currency — amounts in different currencies are
 * never added together.
 */
export function summariseEarnings(
  rows: Pick<EarningsRow, 'currency' | 'clicks' | 'ordered_items' | 'shipped_items' | 'revenue' | 'earnings'>[],
): EarningsTotals[] {
  const byCurrency = new Map<string, EarningsTotals>()
  for (const row of rows) {
    const totals = byCurrency.get(row.currency) ?? {
      currency: row.currency,
      clicks: 0,
      ordered_items: 0,
      shipped_items: 0,
      revenue: 0,
      earnings: 0,
    }
    totals.clicks += row.clicks
    totals.ordered_items += row.ordered_items
    totals.shipped_items += row.shipped_items
    totals.revenue += row.revenue
    totals.earnings += row.earnings
    byCurrency.set(row.currency, totals)
  }
  return Array.from(byCurrency.values()).sort((a, b) => a.currency.localeCompare(b.currency))
}
