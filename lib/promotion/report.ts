import type { SupabaseClient } from '@supabase/supabase-js'
import { getPlacement } from '@/lib/ads/placements'
import { formatCtr } from '@/lib/ads/stats'
import { SITE_SPONSOR_PLACEMENT, SPONSOR_PLACEMENT } from './newsletter-sponsor'
import { CAMPAIGN_STATE_LABEL, addDays, campaignState, ukToday, type PromotionCampaign } from './campaigns'

// The monthly campaign report. Totals only: the events behind it hold no
// visitor data, and the export deliberately leaves out enquirer contact
// details, prices, payment references and private notes, so it is safe to
// share with the podcast owner.

export interface ReportRow { day: string; adId: string; ad: string; placement: string; impressions: number; clicks: number }
export interface NewsletterRow { issue: number; sentAt: string; ad: string; clicks: number | null }
export interface CampaignReport { month: string; from: string; to: string; rows: ReportRow[]; newsletters: NewsletterRow[]; impressions: number; clicks: number }

export const REPORT_NOTES = [
  'An impression is counted when at least half of the advert is on screen for one second, at most once per visitor session, page and half hour.',
  'A click is counted when a visitor follows the advert to its destination. Known bots are excluded. Some browsers and blockers prevent counting.',
  'These figures measure the advert only. They do not measure listens or downloads, and no listener numbers or rankings are promised.',
]

/** '2026-12' -> its first and last day; anything invalid falls back to the current month. */
export function monthRange(month: string | null | undefined, now: Date = new Date()): { month: string; from: string; to: string } {
  const m = month && /^20\d{2}-(0[1-9]|1[0-2])$/.test(month) ? month : ukToday(now).slice(0, 7)
  const from = `${m}-01`
  return { month: m, from, to: addDays(`${addMonths(m, 1)}-01`, -1) }
}

export function addMonths(month: string, n: number): string {
  const d = new Date(`${month}-01T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + n)
  return d.toISOString().slice(0, 7)
}

/** Throws on a database error: a failed query must never be reported as zero. */
export async function getCampaignReport(admin: SupabaseClient, campaignId: string, month?: string | null): Promise<CampaignReport> {
  const range = monthRange(month)
  const [stats, ads] = await Promise.all([
    admin.rpc('promotion_campaign_daily', { p_campaign_id: campaignId, p_from: range.from, p_to: range.to }),
    admin.from('ads').select('id, title').eq('campaign_id', campaignId),
  ])
  if (stats.error) throw new Error(stats.error.message)
  if (ads.error) throw new Error(ads.error.message)
  const titles = new Map((ads.data ?? []).map(a => [a.id as string, a.title as string]))

  const rows: ReportRow[] = ((stats.data ?? []) as { day: string; ad_id: string; placement: string; impressions: number; clicks: number }[]).map(r => ({
    day: r.day, adId: r.ad_id, ad: titles.get(r.ad_id) ?? 'Advert', placement: r.placement, impressions: Number(r.impressions), clicks: Number(r.clicks),
  }))

  return {
    ...range,
    rows,
    newsletters: titles.size ? await newsletterRows(admin, titles, range) : [],
    impressions: rows.reduce((n, r) => n + r.impressions, 0),
    clicks: rows.reduce((n, r) => n + r.clicks, 0),
  }
}

async function newsletterRows(admin: SupabaseClient, titles: Map<string, string>, range: { from: string; to: string }): Promise<NewsletterRow[]> {
  const sponsored = (column: 'sponsor_ad_id' | 'site_sponsor_ad_id') => admin
    .from('newsletters')
    .select(`id, issue_number, sent_at, ad_id:${column}`)
    .in(column, Array.from(titles.keys()))
    .eq('status', 'sent')
    .order('issue_number', { ascending: true })
  const [slot, site] = await Promise.all([sponsored('sponsor_ad_id'), sponsored('site_sponsor_ad_id')])
  if (slot.error || site.error) throw new Error((slot.error ?? site.error)!.message)
  type Issue = { id: string; issue_number: number; sent_at: string; ad_id: string; placement: string }
  const tag = (rows: unknown, placement: string) => ((rows ?? []) as Issue[]).map(r => ({ ...r, placement }))
  const issues = [...tag(slot.data, SPONSOR_PLACEMENT), ...tag(site.data, SITE_SPONSOR_PLACEMENT)]

  const inMonth = issues.filter(i => {
    const day = i.sent_at ? ukToday(new Date(i.sent_at)) : ''
    return day >= range.from && day <= range.to
  })
  return Promise.all(inMonth.map(async i => {
    const count = () => admin.from('newsletter_events').select('id', { count: 'exact', head: true }).eq('newsletter_id', i.id)
    const [any, clicks] = await Promise.all([count(), count().eq('event_type', 'click').like('url', `%utm_content=${i.placement}%`)])
    if (any.error || clicks.error) throw new Error((any.error ?? clicks.error)!.message)
    // No events at all for an issue means the email provider isn't reporting them, not that nobody clicked
    return { issue: i.issue_number as number, sentAt: i.sent_at as string, ad: titles.get(i.ad_id) ?? 'Advert', clicks: any.count ? clicks.count ?? 0 : null }
  }))
}

/** Quotes a CSV cell and defuses anything a spreadsheet would run as a formula. */
export function csvCell(value: string | number): string {
  const s = typeof value === 'number' ? String(value) : /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

const placementLabel = (key: string) => getPlacement(key)?.label ?? key

/** Per-placement totals, largest first. */
export function byPlacement(report: CampaignReport): { placement: string; label: string; impressions: number; clicks: number }[] {
  const map = new Map<string, { impressions: number; clicks: number }>()
  for (const r of report.rows) {
    const t = map.get(r.placement) ?? { impressions: 0, clicks: 0 }
    map.set(r.placement, { impressions: t.impressions + r.impressions, clicks: t.clicks + r.clicks })
  }
  return Array.from(map, ([placement, t]) => ({ placement, label: placementLabel(placement), ...t })).sort((a, b) => b.impressions - a.impressions)
}

export function reportCsv(campaign: PromotionCampaign, podcastTitle: string | null, report: CampaignReport, now: Date = new Date()): string {
  const lines: (string | number)[][] = [
    ['ListenTrueCrime promotion report'],
    ['Campaign', campaign.name],
    ['Podcast', podcastTitle ?? 'Not linked'],
    ['Status when exported', CAMPAIGN_STATE_LABEL[campaignState(campaign, now)]],
    ['Agreed dates', campaign.starts_on ?? 'Not set', campaign.ends_on ?? 'Not set'],
    ['Trial', campaign.is_trial ? 'Yes' : 'No'],
    ['Report month', report.month],
    ['Exported', ukToday(now)],
    [],
    ['Totals by placement'],
    ['Placement', 'Impressions', 'Clicks', 'Click-through rate'],
    ...byPlacement(report).map(p => [p.label, p.impressions, p.clicks, formatCtr(p)]),
    ['All website placements', report.impressions, report.clicks, formatCtr(report)],
    [],
    ['Daily figures (UK time)'],
    ['Date', 'Advert', 'Placement', 'Impressions', 'Clicks'],
    ...report.rows.map(r => [r.day, r.ad, placementLabel(r.placement), r.impressions, r.clicks]),
    [],
    ['Newsletter issues'],
    ['Issue', 'Sent', 'Advert', 'Clicks'],
    ...report.newsletters.map(n => [n.issue, ukToday(new Date(n.sentAt)), n.ad, n.clicks ?? 'Not recorded by the email provider']),
    [],
    ...REPORT_NOTES.map(n => ['Note', n]),
  ]
  // BOM so Excel reads accents correctly
  return '﻿' + lines.map(l => l.map(csvCell).join(',')).join('\r\n') + '\r\n'
}
