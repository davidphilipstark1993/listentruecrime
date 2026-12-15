import { createHash } from 'crypto'

/** Fingerprint of the words a page was assessed on. Whitespace changes don't count. */
export function contentHash(text: string): string {
  return createHash('sha256').update(text.replace(/\s+/g, ' ').trim()).digest('hex').slice(0, 24)
}
