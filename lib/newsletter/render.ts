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

// ─── Layout and colours ───────────────────────────────────────────────────────
// Light, high-contrast layout: fluid up to 600px (with an Outlook ghost table),
// 16px body copy, and a <style> block that narrows the padding, enlarges the
// copy and stacks the artwork above the text on phones. Clients that ignore
// <style> still get the inline styles, which read fine at any width.

const C = {
  page: '#f4f4f5',
  card: '#ffffff',
  border: '#e4e4e7',
  text: '#18181b',
  muted: '#52525b',
  accent: '#be123c',
  masthead: '#111111',
  panel: '#fafafa',
} as const

const SERIF = 'Georgia,serif'
const TEXT_STYLE = `color:${C.text};font-size:16px;line-height:1.65;margin:0 0 16px;`
const KICKER_STYLE = `color:${C.accent};font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;margin:0 0 8px;`
const LINK_STYLE = `color:${C.accent};text-decoration:underline;`

/** Marks the footer row, so send-time additions (lib/email/referral-promo.ts) can go just above it. */
export const NEWSLETTER_FOOTER_MARKER = '<!-- ltc:footer -->'

const MOBILE_CSS = `
  body { margin:0 !important; padding:0 !important; -webkit-text-size-adjust:100%; }
  a { color:${C.accent}; }
  @media only screen and (max-width: 620px) {
    .ltc-outer { padding:12px 8px !important; }
    .ltc-px { padding-left:18px !important; padding-right:18px !important; }
    .ltc-copy { font-size:17px !important; }
    .ltc-art { display:block !important; width:auto !important; padding:0 0 12px !important; }
    .ltc-stack { display:block !important; width:100% !important; }
    .ltc-title { font-size:22px !important; }
  }`

// ─── Links in editor-written text ─────────────────────────────────────────────

type Segment = { text: string } | { text: string; href: string }

/**
 * Amazon Associates forbids affiliate links in email (the same rule as
 * safeBookshopPicks), so an Amazon URL typed into the copy is never linked:
 * its label stays as plain text and the URL is dropped.
 */
function emailSafeHref(raw: string): string | null {
  let url: URL
  try { url = new URL(raw) } catch { return null }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  const host = url.hostname.toLowerCase()
  if (/(^|\.)amazon\.[a-z.]+$/.test(host) || /(^|\.)amzn\.[a-z]+$/.test(host) || host === 'a.co') return null
  return url.toString()
}

const LINK_RE = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|\s?\[(https?:\/\/[^\s\]]+)\]/g
const MAX_LABEL = 90

/** Where the label of a "Label [https://…]" link starts, searching back from `end` no further than `from`. */
function labelStart(line: string, from: number, end: number, afterLink: boolean): number {
  const before = line.slice(from, end)
  // Sentence breaks, commas and semicolons end a label. A colon only does after an earlier link
  // on the line ("[url]: description"), because titles often contain one.
  const breaks = afterLink ? /(?:[.!?]\s|[,;:]\s*)/g : /(?:[.!?]\s|[,;]\s*)/g
  let cut = 0
  for (let m = breaks.exec(before); m; m = breaks.exec(before)) cut = m.index + m[0].length
  // An unclosed bracket also ends one ("see (Foo [url])"); a closed one is part of the title ("The Lost (RNZ)").
  const open = before.lastIndexOf('(')
  if (open >= cut && before.indexOf(')', open) === -1) cut = open + 1
  let s = from + cut
  const lead = /^(?:\s*(?:[-–—*•]\s+)?)(?:(?:and|or|&)\s+)?/i.exec(line.slice(s, end))
  if (lead) s += lead[0].length
  return s
}

/** Splits one line into plain text and links: Markdown [label](url) and the house style "Label [url]". */
function lineSegments(line: string): Segment[] {
  const out: Segment[] = []
  let from = 0
  let afterLink = false
  LINK_RE.lastIndex = 0
  for (let m = LINK_RE.exec(line); m; m = LINK_RE.exec(line)) {
    if (m[1] !== undefined) {
      if (m.index > from) out.push({ text: line.slice(from, m.index) })
      const href = emailSafeHref(m[2])
      out.push(href ? { text: m[1], href } : { text: m[1] })
    } else {
      const href = emailSafeHref(m[3])
      const s = labelStart(line, from, m.index, afterLink)
      const label = line.slice(s, m.index).trim()
      if (s > from) out.push({ text: line.slice(from, s) })
      if (!label || label.length > MAX_LABEL) {
        // No usable label: keep the text and show a short form of the address as the link.
        if (label) out.push({ text: `${label} ` })
        if (href) out.push({ text: href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), href })
      } else {
        out.push(href ? { text: label, href } : { text: label })
      }
    }
    from = m.index + m[0].length
    afterLink = true
  }
  if (from < line.length) out.push({ text: line.slice(from) })
  return out
}

/** Escaped HTML for editor-written text, with its links made clickable. Newlines become <br />. */
export function linkifiedHtml(text: string): string {
  return text
    .split('\n')
    .map(line => lineSegments(line)
      .map(s => ('href' in s ? `<a href="${escHtml(s.href)}" style="${LINK_STYLE}">${escHtml(s.text)}</a>` : escHtml(s.text)))
      .join(''))
    .join('<br />')
}

/** Blank line = new paragraph, single newline = line break. */
function paragraphsHtml(text: string, style: string): string {
  return text
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => `<p class="ltc-copy" style="${style}">${linkifiedHtml(p)}</p>`)
    .join('')
}

function textBlockRow(kicker: string | null, text: string | null | undefined, opts: { accent?: boolean; top: number; bottom: number }): string {
  if (!text?.trim()) return ''
  const inner = `${kicker ? `<p style="${KICKER_STYLE}">${kicker}</p>` : ''}${paragraphsHtml(text, TEXT_STYLE)}`
  return `
      <tr>
        <td class="ltc-px" style="padding:${opts.top}px 32px ${opts.bottom}px;">
          ${opts.accent ? `<div style="border-left:3px solid ${C.accent};padding:2px 0 2px 16px;">${inner}</div>` : inner}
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

const BOX_STYLE = `border:1px solid ${C.border};background:${C.panel};border-radius:10px;padding:20px 22px;`
const SMALL_PRINT = `color:${C.muted};font-size:13px;line-height:1.5;`

function bookshopRowHtml(input: NewsletterRenderInput): string {
  const picks = safeBookshopPicks(input)
  if (!picks.length) return ''
  const items = picks.map(p => `
          <p style="margin:0 0 14px;">
            <a href="${BASE}${escHtml(p.path)}" style="color:${C.text};font-weight:700;font-size:17px;font-family:${SERIF};text-decoration:none;">${escHtml(p.title)} <span style="color:${C.accent};">→</span></a>
            <span style="display:block;color:${C.muted};font-size:15px;line-height:1.55;margin-top:3px;">${escHtml(p.description)}</span>
          </p>`).join('')
  return `
      <tr>
        <td class="ltc-px" style="padding:28px 32px 8px;">
          <div style="${BOX_STYLE}">
            <p style="${KICKER_STYLE}">Ad · From the bookshop</p>
            ${items}
            <p style="${SMALL_PRINT}margin:4px 0 0;">${escHtml(BOOKSHOP_DISCLOSURE)}</p>
          </div>
        </td>
      </tr>`
}

const SPONSOR_NOTE = 'Paid placement. Sponsors have no say in our five picks, reviews or ratings.'

/** 80×80 artwork beside the text; on phones the <style> block stacks it above. */
function artAndText(img: string, text: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
              <td class="ltc-art" width="80" valign="top" style="width:80px;padding-right:16px;">${img}</td>
              <td class="ltc-stack" valign="top">${text}</td>
            </tr></table>`
}

function sponsorRowHtml(s: NewsletterSponsor | null | undefined, label = 'Ad · Sponsored'): string {
  if (!s) return ''
  const text = `
                <p style="color:${C.text};font-weight:700;font-size:19px;line-height:1.3;font-family:${SERIF};margin:0 0 6px;">${escHtml(s.title)}</p>
                ${s.description ? `<p class="ltc-copy" style="color:${C.text};font-size:16px;line-height:1.65;margin:0 0 10px;">${escHtml(s.description)}</p>` : ''}
                <a href="${escHtml(s.href)}" rel="sponsored" style="color:${C.accent};text-decoration:none;font-size:14px;font-weight:600;">${escHtml(s.buttonText)} →</a>`
  return `
      <tr>
        <td class="ltc-px" style="padding:28px 32px 8px;">
          <div style="${BOX_STYLE}">
            <p style="${KICKER_STYLE}">${label}</p>
            ${artAndText(`<img src="${escHtml(s.imageUrl)}" width="80" height="80" alt="" style="border-radius:10px;display:block;width:80px;height:80px;object-fit:cover;" />`, text)}
            <p style="${SMALL_PRINT}margin:12px 0 0;">${SPONSOR_NOTE}</p>
          </div>
        </td>
      </tr>`
}

function listenLink(label: string, url: string | null): string {
  if (!url) return ''
  return `<a href="${escHtml(url)}" style="color:${C.accent};text-decoration:none;font-size:14px;font-weight:600;margin-right:16px;display:inline-block;line-height:2;">${label} →</a>`
}

function renderItemHtml(item: NewsletterRenderItem): string {
  const podcastUrl = item.slug ? `${BASE}/podcasts/${item.slug}` : item.websiteUrl ?? '#'
  const meta = [
    item.hosts ? `Hosted by ${item.hosts}` : null,
    item.format,
    item.episodeCount != null ? `${item.episodeCount} episodes` : null,
    item.score != null ? `${item.score}/10` : null,
  ].filter(Boolean).join(' · ')

  const text = `
              <div style="display:inline-block;width:26px;height:26px;background:${C.accent};border-radius:50%;text-align:center;line-height:26px;color:#ffffff;font-weight:700;font-size:13px;font-family:${SERIF};margin-bottom:8px;">
                ${item.position}
              </div>
              <a href="${escHtml(podcastUrl)}" style="color:${C.text};font-weight:700;font-size:19px;line-height:1.3;font-family:${SERIF};text-decoration:none;display:block;margin-bottom:4px;">
                ${escHtml(item.title)}
              </a>
              ${meta ? `<p style="color:${C.muted};font-size:14px;line-height:1.5;margin:0 0 10px;">${escHtml(meta)}</p>` : ''}
              <div class="ltc-copy" style="color:${C.text};font-size:16px;line-height:1.65;margin-bottom:10px;">${linkifiedHtml(item.blurb)}</div>
              <div>
                ${listenLink('Apple Podcasts', item.appleUrl)}
                ${listenLink('Spotify', item.spotifyUrl)}
                ${listenLink('Listen', item.listenUrl)}
                ${listenLink('Website', item.websiteUrl)}
              </div>`

  return `
    <tr>
      <td class="ltc-px" style="padding:28px 32px;border-bottom:1px solid ${C.border};">
        ${item.artworkUrl
          ? artAndText(`<img src="${escHtml(item.artworkUrl)}" width="80" height="80" alt="${escHtml(item.title)}" style="border-radius:10px;display:block;width:80px;height:80px;" />`, text)
          : text}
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
<meta name="x-apple-disable-message-reformatting" />
<meta name="color-scheme" content="light" />
<meta name="supported-color-schemes" content="light" />
<title>${escHtml(input.title)}</title>
<style>${MOBILE_CSS}
</style>
</head>
<body style="margin:0;padding:0;background:${C.page};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;-webkit-text-size-adjust:100%;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page};">
  <tr><td class="ltc-outer" align="center" style="padding:32px 16px;">
    <!--[if mso]><table role="presentation" width="600" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:${C.card};border:1px solid ${C.border};border-radius:12px;overflow:hidden;">
      <tr>
        <td class="ltc-px" style="background:${C.masthead};padding:28px 32px 20px;text-align:center;">
          <a href="${BASE}">
            <img src="${BASE}/logo.png" width="64" height="64" alt="ListenTrueCrime" style="border-radius:50%;display:block;margin:0 auto 12px;" />
          </a>
          <a href="${BASE}" style="color:#ffffff;font-family:${SERIF};font-size:22px;font-weight:700;text-decoration:none;letter-spacing:0.5px;">
            ListenTrueCrime
          </a>
          <p style="color:#d4d4d8;font-size:13px;margin:8px 0 0;">The true crime podcast database</p>
        </td>
      </tr>
      <tr>
        <td class="ltc-px" style="background:${C.accent};padding:24px 32px;text-align:center;">
          <h1 class="ltc-title" style="color:#ffffff;font-family:${SERIF};font-size:24px;line-height:1.3;margin:0;font-weight:700;">
            ${escHtml(input.title)}
          </h1>
        </td>
      </tr>
      ${textBlockRow("Editor's note", input.editorsNote, { accent: true, top: 28, bottom: 4 })}
      ${textBlockRow(null, input.body ?? input.intro, { top: 24, bottom: 4 })}
      ${sponsorRowHtml(input.siteSponsor, 'Ad · Site sponsor')}
      <tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table></td></tr>
      ${sponsorRowHtml(input.sponsor)}
      ${textBlockRow('Wrapping up', input.conclusion, { top: 28, bottom: 8 })}
      ${bookshopRowHtml(input)}
      ${NEWSLETTER_FOOTER_MARKER}
      <tr>
        <td class="ltc-px" style="padding:24px 32px;text-align:center;border-top:1px solid ${C.border};">
          <p style="color:${C.muted};font-size:13px;line-height:1.5;margin:0 0 6px;">
            You're receiving this because you subscribed at listentruecrime.com.
          </p>
          <p style="color:${C.muted};font-size:13px;line-height:1.5;margin:0;">
            © ${new Date().getFullYear()} ListenTrueCrime &nbsp;·&nbsp;
            <a href="${BASE}" style="color:${C.accent};text-decoration:none;">Visit site</a>
            &nbsp;·&nbsp;
            <a href="%asm_group_unsubscribe_raw_url%" style="color:${C.accent};text-decoration:none;">Unsubscribe</a>
          </p>
        </td>
      </tr>
    </table>
    <!--[if mso]></td></tr></table><![endif]-->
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
