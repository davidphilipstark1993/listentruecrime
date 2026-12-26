import { BASE } from '@/lib/seo/config'
import { BOOKSHOP_DISCLOSURE, BOOKSHOP_PICKS, BOOKSHOP_SECTION_ENABLED, type BookshopPick } from './bookshop'

export type { BookshopPick }

export interface NewsletterRenderItem {
  position: number
  title: string
  slug: string | null // set once the podcast has a live LTC page
  artworkUrl: string | null
  hosts: string | null
  format: string | null
  episodeCount: number | null
  score: number | null
  blurb: string
  appleUrl: string | null
  spotifyUrl: string | null
  websiteUrl: string | null
  /** Generic listen link for manually-curated picks that only have one URL, not a split Apple/Spotify pair. */
  listenUrl: string | null
}

/** The single paid slot in an issue. Always rendered with its "Ad · Sponsored" label. */
export interface NewsletterSponsor {
  title: string
  description: string | null
  buttonText: string
  imageUrl: string
  href: string
}

export interface NewsletterRenderInput {
  title: string
  /** Legacy single intro paragraph; only used when `body` is empty. */
  intro?: string | null
  /** Short personal note from the editor, shown first under the title. */
  editorsNote?: string | null
  /** Main text shown before the five podcasts. */
  body?: string | null
  /** Wrap-up / preview of the next issue, shown after the five podcasts. */
  conclusion?: string | null
  /**
   * "From the bookshop" affiliate section (Ad-labelled, links to LTC
   * pages only — never Amazon; see ./bookshop.ts). Shown by default;
   * set false to leave it out of an issue.
   */
  bookshop?: boolean
  /** Override the configured picks (defaults to BOOKSHOP_PICKS). */
  bookshopPicks?: BookshopPick[]
  /** Campaign sponsor, already checked by loadIssueSponsor (lib/promotion/newsletter-sponsor.ts). */
  sponsor?: NewsletterSponsor | null
  /** The Site-Wide Sponsor's callout, shown before the five podcasts. */
  siteSponsor?: NewsletterSponsor | null
  items: NewsletterRenderItem[]
}

/** Blank line = new paragraph, single newline = line break. */
function paragraphsHtml(text: string, style: string): string {
  return text
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => `<p style="${style}">${escHtml(p).replace(/\n/g, '<br />')}</p>`)
    .join('')
}

const TEXT_STYLE = 'color:#e5e5e5;font-size:15px;line-height:1.6;margin:0 0 14px;'
const KICKER_STYLE = 'color:#be123c;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;margin:0 0 8px;'

function textBlockRow(kicker: string | null, text: string | null | undefined, opts: { accent?: boolean; top: number; bottom: number }): string {
  if (!text?.trim()) return ''
  const inner = `${kicker ? `<p style="${KICKER_STYLE}">${kicker}</p>` : ''}${paragraphsHtml(text, TEXT_STYLE)}`
  return `
      <tr>
        <td style="padding:${opts.top}px 32px ${opts.bottom}px;">
          ${opts.accent ? `<div style="border-left:3px solid #be123c;padding:2px 0 2px 16px;">${inner}</div>` : inner}
        </td>
      </tr>`
}

/**
 * Picks that are safe to put in an email: site-relative LTC paths only.
 * Amazon Associates forbids affiliate links in email, so an absolute or
 * protocol-relative URL (amazon.* included) is dropped rather than
 * rendered — the affiliate links live on the LTC page being linked to.
 */
function safeBookshopPicks(input: NewsletterRenderInput): BookshopPick[] {
  if (input.bookshop === false || !BOOKSHOP_SECTION_ENABLED) return []
  return (input.bookshopPicks ?? BOOKSHOP_PICKS).filter(
    p => p.title.trim() && p.path.startsWith('/') && !p.path.startsWith('//'),
  )
}

function bookshopRowHtml(input: NewsletterRenderInput): string {
  const picks = safeBookshopPicks(input)
  if (!picks.length) return ''
  const items = picks.map(p => `
          <p style="margin:0 0 12px;">
            <a href="${BASE}${escHtml(p.path)}" style="color:#ffffff;font-weight:700;font-size:15px;font-family:Georgia,serif;text-decoration:none;">${escHtml(p.title)} →</a>
            <span style="display:block;color:#b4b4b4;font-size:13px;line-height:1.5;margin-top:2px;">${escHtml(p.description)}</span>
          </p>`).join('')
  return `
      <tr>
        <td style="padding:28px 32px 8px;">
          <div style="border:1px solid #262626;border-radius:10px;padding:20px 22px;">
            <p style="${KICKER_STYLE}">Ad · From the bookshop</p>
            ${items}
            <p style="color:#777;font-size:11px;line-height:1.5;margin:4px 0 0;">${escHtml(BOOKSHOP_DISCLOSURE)}</p>
          </div>
        </td>
      </tr>`
}

const SPONSOR_NOTE = 'Paid placement. Sponsors have no say in our five picks, reviews or ratings.'

function sponsorRowHtml(s: NewsletterSponsor | null | undefined, label = 'Ad · Sponsored'): string {
  if (!s) return ''
  return `
      <tr>
        <td style="padding:28px 32px 8px;">
          <div style="border:1px solid #262626;border-radius:10px;padding:20px 22px;">
            <p style="${KICKER_STYLE}">${label}</p>
            <table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
              <td width="80" valign="top" style="padding-right:16px;">
                <img src="${escHtml(s.imageUrl)}" width="80" height="80" alt="" style="border-radius:10px;display:block;object-fit:cover;" />
              </td>
              <td valign="top">
                <p style="color:#ffffff;font-weight:700;font-size:17px;font-family:Georgia,serif;margin:0 0 6px;">${escHtml(s.title)}</p>
                ${s.description ? `<p style="color:#e5e5e5;font-size:14px;line-height:1.6;margin:0 0 10px;">${escHtml(s.description)}</p>` : ''}
                <a href="${escHtml(s.href)}" rel="sponsored" style="color:#be123c;text-decoration:none;font-size:13px;font-weight:600;">${escHtml(s.buttonText)} →</a>
              </td>
            </tr></table>
            <p style="color:#777;font-size:11px;line-height:1.5;margin:12px 0 0;">${SPONSOR_NOTE}</p>
          </div>
        </td>
      </tr>`
}

function listenLink(label: string, url: string | null): string {
  if (!url) return ''
  return `<a href="${url}" style="color:#be123c;text-decoration:none;font-size:13px;font-weight:600;margin-right:14px;">${label} →</a>`
}

function renderItemHtml(item: NewsletterRenderItem): string {
  const podcastUrl = item.slug ? `${BASE}/podcasts/${item.slug}` : item.websiteUrl ?? '#'
  const meta = [
    item.hosts ? `Hosted by ${escHtml(item.hosts)}` : null,
    item.format,
    item.episodeCount != null ? `${item.episodeCount} episodes` : null,
    item.score != null ? `${item.score}/10` : null,
  ].filter(Boolean).join(' · ')

  return `
    <tr>
      <td style="padding:28px 32px;border-bottom:1px solid #262626;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            ${item.artworkUrl ? `
            <td width="80" valign="top" style="padding-right:16px;">
              <img src="${item.artworkUrl}" width="80" height="80" alt="${escHtml(item.title)}" style="border-radius:10px;display:block;" />
            </td>` : ''}
            <td valign="top">
              <div style="display:inline-block;width:24px;height:24px;background:#be123c;border-radius:50%;text-align:center;line-height:24px;color:#fff;font-weight:700;font-size:12px;font-family:Georgia,serif;margin-bottom:6px;">
                ${item.position}
              </div>
              <a href="${podcastUrl}" style="color:#ffffff;font-weight:700;font-size:17px;font-family:Georgia,serif;text-decoration:none;display:block;margin-bottom:4px;">
                ${escHtml(item.title)}
              </a>
              ${meta ? `<p style="color:#999;font-size:12px;margin:0 0 10px;">${escHtml(meta)}</p>` : ''}
              <div style="color:#e5e5e5;font-size:14px;line-height:1.6;white-space:pre-line;margin-bottom:10px;">${escHtml(item.blurb)}</div>
              <div>
                ${listenLink('Apple Podcasts', item.appleUrl)}
                ${listenLink('Spotify', item.spotifyUrl)}
                ${listenLink('Listen', item.listenUrl)}
                ${listenLink('Website', item.websiteUrl)}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>`
}

export function renderNewsletterHtml(input: NewsletterRenderInput): string {
  const rows = input.items.sort((a, b) => a.position - b.position).map(renderItemHtml).join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>${escHtml(input.title)}</title>
</head>
<body style="margin:0;padding:0;background:#000000;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#000000;">
  <tr><td align="center" style="padding:32px 16px;">
    <table width="600" cellpadding="0" cellspacing="0" border="0" style="background:#000000;border:1px solid #1a1a1a;border-radius:12px;overflow:hidden;max-width:600px;">
      <tr>
        <td style="background:#000000;padding:32px 32px 20px;text-align:center;">
          <a href="${BASE}">
            <img src="${BASE}/logo.png" width="72" height="72" alt="ListenTrueCrime" style="border-radius:50%;display:block;margin:0 auto 12px;" />
          </a>
          <a href="${BASE}" style="color:#ffffff;font-family:Georgia,serif;font-size:22px;font-weight:700;text-decoration:none;letter-spacing:0.5px;">
            ListenTrueCrime
          </a>
          <p style="color:#999;font-size:13px;margin:8px 0 0;">The true crime podcast database</p>
        </td>
      </tr>
      <tr>
        <td style="background:#be123c;padding:28px 32px;text-align:center;">
          <h1 style="color:#ffffff;font-family:Georgia,serif;font-size:24px;margin:0;font-weight:700;">
            ${escHtml(input.title)}
          </h1>
        </td>
      </tr>
      ${textBlockRow("Editor's note", input.editorsNote, { accent: true, top: 28, bottom: 4 })}
      ${textBlockRow(null, input.body ?? input.intro, { top: 24, bottom: 4 })}
      ${sponsorRowHtml(input.siteSponsor, 'Ad · Site sponsor')}
      <tr><td><table width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table></td></tr>
      ${sponsorRowHtml(input.sponsor)}
      ${textBlockRow('Wrapping up', input.conclusion, { top: 28, bottom: 8 })}
      ${bookshopRowHtml(input)}
      <tr>
        <td style="padding:20px 32px;text-align:center;">
          <p style="color:#999;font-size:12px;margin:0 0 6px;">
            You're receiving this because you subscribed at listentruecrime.com.
          </p>
          <p style="color:#777;font-size:11px;margin:0;">
            © ${new Date().getFullYear()} ListenTrueCrime &nbsp;·&nbsp;
            <a href="${BASE}" style="color:#be123c;text-decoration:none;">Visit site</a>
            &nbsp;·&nbsp;
            <a href="%asm_group_unsubscribe_raw_url%" style="color:#be123c;text-decoration:none;">Unsubscribe</a>
          </p>
        </td>
      </tr>
    </table>
  </td></tr>
</table>
</body>
</html>`
}

export function renderNewsletterPlainText(input: NewsletterRenderInput): string {
  const parts = [input.title, '']
  if (input.editorsNote?.trim()) parts.push("EDITOR'S NOTE", input.editorsNote.trim(), '')
  const body = (input.body ?? input.intro)?.trim()
  if (body) parts.push(body, '')

  if (input.siteSponsor) {
    const s = input.siteSponsor
    parts.push('SITE SPONSOR (Ad)', s.title, ...(s.description ? [s.description] : []), `${s.buttonText}: ${s.href}`, SPONSOR_NOTE, '')
  }

  for (const item of input.items.sort((a, b) => a.position - b.position)) {
    const podcastUrl = item.slug ? `${BASE}/podcasts/${item.slug}` : item.websiteUrl ?? ''
    parts.push(`${item.position}. ${item.title}`)
    if (item.hosts) parts.push(`Hosted by ${item.hosts}`)
    parts.push(item.blurb)
    if (podcastUrl) parts.push(`Read more: ${podcastUrl}`)
    if (item.appleUrl) parts.push(`Apple Podcasts: ${item.appleUrl}`)
    if (item.spotifyUrl) parts.push(`Spotify: ${item.spotifyUrl}`)
    if (item.listenUrl) parts.push(`Listen: ${item.listenUrl}`)
    parts.push('')
  }

  if (input.sponsor) {
    const s = input.sponsor
    parts.push('SPONSORED (Ad)', s.title, ...(s.description ? [s.description] : []), `${s.buttonText}: ${s.href}`, SPONSOR_NOTE, '')
  }

  if (input.conclusion?.trim()) parts.push('WRAPPING UP', input.conclusion.trim(), '')

  const picks = safeBookshopPicks(input)
  if (picks.length) {
    parts.push('FROM THE BOOKSHOP (Ad)')
    for (const p of picks) parts.push(`- ${p.title}: ${p.description}`, `  ${BASE}${p.path}`)
    parts.push(BOOKSHOP_DISCLOSURE, '')
  }

  parts.push(`— ListenTrueCrime (${BASE})`)
  return parts.join('\n')
}

function escHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
