// Finds where the mid-article newsletter box goes in a post's MDX.

/** Component the article page renders for the tag inserted here. */
export const INLINE_BOX_TAG = '<NewsletterInline />'

const TARGET = 1 / 3

/** Any tag this module inserts, so a second box is never placed right after the first. */
const INSERTED_TAG_RE = /^<[A-Z][A-Za-z]*Inline \/>$/

/**
 * Inserts the box before the section heading (## or ###) nearest to a third of
 * the way through. Never before the first section, between a heading and its
 * first sub-heading, or inside a code block or component. Returns the content
 * unchanged if there is no such place.
 */
export function insertInlineBox(mdx: string, opts: { target?: number; tag?: string } = {}): string {
  const target = opts.target ?? TARGET
  const tag = opts.tag ?? INLINE_BOX_TAG
  const lines = mdx.split('\n')
  let inCode = false
  let inTag = false      // inside a multi-line opening tag: <Foo\n prop="..."\n>
  let depth = 0          // inside <Callout> … </Callout> and similar
  let seenHeading = false
  let offset = 0
  let previous = ''      // last non-blank line
  let best: { line: number; distance: number } | null = null

  lines.forEach((line, i) => {
    const start = offset
    offset += line.length + 1
    if (/^(```|~~~)/.test(line)) inCode = !inCode
    else if (!inCode) {
      const opens = /^\s*<[A-Za-z]/.test(line)
      if (opens || inTag) {
        inTag = !/>\s*$/.test(line)
        if (!inTag && !/\/>\s*$/.test(line) && !/<\/[A-Za-z]+>\s*$/.test(line)) depth++
      } else if (/<\/[A-Za-z]+>\s*$/.test(line)) depth = Math.max(0, depth - 1)
      else if (depth === 0 && /^#{2,3}\s/.test(line)) {
        if (seenHeading && !/^#{2,3}\s/.test(previous) && !INSERTED_TAG_RE.test(previous.trim())) {
          const distance = Math.abs(start / mdx.length - target)
          if (!best || distance < best.distance) best = { line: i, distance }
        }
        seenHeading = true
      }
    }
    if (line.trim()) previous = line
  })

  const found = best as { line: number } | null
  if (!found) return mdx
  return [...lines.slice(0, found.line), tag, '', ...lines.slice(found.line)].join('\n')
}
