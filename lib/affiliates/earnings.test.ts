import { describe, expect, it } from 'vitest'
import {
  dedupeEarningsRows,
  earningsDedupeKey,
  parseCsv,
  parseEarningsCsv,
  parseReportDate,
  parseReportNumber,
  summariseEarnings,
} from './earnings'

// Fixture figures are made up for parser tests only — never real
// Associates data, and never presented as earnings anywhere.

const UK_REPORT = [
  'Date,Tracking ID,ASIN,Product Title,Clicks,Items Ordered,Items Shipped,Shipped Items Revenue,Total Earnings,Currency',
  '2026-12-01,example-21,0000000000,"A Book, With Comma",12,2,1,£19.99,£0.90,GBP',
  '2026-12-02,example-21,0000000000,"A Book, With Comma",5,0,1,£19.99,£0.90,GBP',
  'Total,,,,17,2,2,£39.98,£1.80,',
].join('\n')

const US_REPORT = [
  'Some preamble line from the export',
  'Date,Store ID,ASIN,Title,Clicks,Ordered Items,Shipped Items,Product Revenue,Advertising Fees,Conversion',
  '12/01/2026,example-20,B000000000,Another Book,20,3,2,"$1,234.56",$12.34,15%',
].join('\n')

describe('parseCsv', () => {
  it('handles quotes, escaped quotes, CRLF and a BOM', () => {
    expect(parseCsv('\uFEFFa,"b,""c""",d\r\ne,f,g')).toEqual([
      ['a', 'b,"c"', 'd'],
      ['e', 'f', 'g'],
    ])
  })

  it('drops blank rows', () => {
    expect(parseCsv('a,b\n\n,\nc,d')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ])
  })
})

describe('parseReportNumber', () => {
  it('strips currency symbols, commas and percent signs', () => {
    expect(parseReportNumber('£1,234.56')).toBe(1234.56)
    expect(parseReportNumber('$0.00')).toBe(0)
    expect(parseReportNumber('15%')).toBe(15)
  })

  it('reads parenthesised values as negative and blanks as zero', () => {
    expect(parseReportNumber('(12.30)')).toBe(-12.3)
    expect(parseReportNumber('')).toBe(0)
    expect(parseReportNumber(undefined)).toBe(0)
    expect(parseReportNumber('n/a')).toBe(0)
  })
})

describe('parseReportDate', () => {
  it('reads ISO dates', () => {
    expect(parseReportDate('2026-12-01', 'uk')).toBe('2026-12-01')
  })

  it('reads UK slash dates day-first and US slash dates month-first', () => {
    expect(parseReportDate('01/12/2026', 'uk')).toBe('2026-12-01')
    expect(parseReportDate('12/01/2026', 'us')).toBe('2026-12-01')
  })

  it('lets a part over 12 settle the order', () => {
    expect(parseReportDate('13/12/2026', 'us')).toBe('2026-12-13')
    expect(parseReportDate('12/13/2026', 'uk')).toBe('2026-12-13')
  })

  it('rejects garbage', () => {
    expect(parseReportDate('Total', 'uk')).toBeNull()
    expect(parseReportDate('', 'uk')).toBeNull()
    expect(parseReportDate(undefined, 'uk')).toBeNull()
  })
})

describe('parseEarningsCsv', () => {
  it('parses a UK report and skips the totals row', () => {
    const result = parseEarningsCsv(UK_REPORT, { marketplace: 'uk' })
    expect(result.rows).toHaveLength(2)
    expect(result.skippedRows).toBe(1)
    expect(result.unmappedColumns).toEqual([])
    expect(result.rows[0]).toMatchObject({
      report_date: '2026-12-01',
      marketplace: 'uk',
      tracking_id: 'example-21',
      asin: '0000000000',
      product_title: 'A Book, With Comma',
      clicks: 12,
      ordered_items: 2,
      shipped_items: 1,
      revenue: 19.99,
      earnings: 0.9,
      currency: 'GBP',
    })
  })

  it('parses a US report with preamble, different headers and no currency column', () => {
    const result = parseEarningsCsv(US_REPORT, { marketplace: 'us' })
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({
      report_date: '2026-12-01',
      marketplace: 'us',
      tracking_id: 'example-20',
      revenue: 1234.56,
      earnings: 12.34,
      currency: 'USD', // defaulted from the marketplace
    })
    expect(result.unmappedColumns).toEqual(['Conversion'])
  })

  it('reports unmapped columns instead of dropping them silently', () => {
    const csv = 'Date,Clicks,Total Earnings,Mystery Column\n2026-12-01,3,£0.10,whatever'
    const result = parseEarningsCsv(csv, { marketplace: 'uk' })
    expect(result.unmappedColumns).toEqual(['Mystery Column'])
    expect(result.rows[0].currency).toBe('GBP')
  })

  it('refuses a file with no date column', () => {
    const result = parseEarningsCsv('Name,Value\nfoo,1', { marketplace: 'uk' })
    expect(result.rows).toEqual([])
    expect(result.errors[0]).toMatch(/does not look like/)
  })

  it('is idempotent: importing the same file twice yields identical dedupe keys', () => {
    const first = parseEarningsCsv(UK_REPORT, { marketplace: 'uk' }).rows
    const second = parseEarningsCsv(UK_REPORT, { marketplace: 'uk' }).rows
    expect(second.map(r => r.dedupe_key)).toEqual(first.map(r => r.dedupe_key))
    // Upserting both batches collapses to one row per natural key.
    expect(dedupeEarningsRows([...first, ...second])).toHaveLength(first.length)
  })

  it('a restated row keeps its key so it replaces rather than double-counts', () => {
    const original = parseEarningsCsv(UK_REPORT, { marketplace: 'uk' }).rows[0]
    const restated = { ...original, earnings: 1.05, shipped_items: 2 }
    expect(earningsDedupeKey(restated)).toBe(original.dedupe_key)
    const merged = dedupeEarningsRows([original, restated])
    expect(merged).toHaveLength(1)
    expect(merged[0].earnings).toBe(1.05)
  })
})

describe('summariseEarnings', () => {
  it('never adds amounts in different currencies together', () => {
    const totals = summariseEarnings([
      { currency: 'GBP', clicks: 10, ordered_items: 1, shipped_items: 1, revenue: 20, earnings: 1 },
      { currency: 'USD', clicks: 5, ordered_items: 1, shipped_items: 0, revenue: 30, earnings: 2 },
      { currency: 'GBP', clicks: 2, ordered_items: 0, shipped_items: 1, revenue: 10, earnings: 0.5 },
    ])
    expect(totals).toEqual([
      { currency: 'GBP', clicks: 12, ordered_items: 1, shipped_items: 2, revenue: 30, earnings: 1.5 },
      { currency: 'USD', clicks: 5, ordered_items: 1, shipped_items: 0, revenue: 30, earnings: 2 },
    ])
  })
})
