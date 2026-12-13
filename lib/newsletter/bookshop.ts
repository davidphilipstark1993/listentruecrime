/**
 * "From the bookshop" — the recurring affiliate section in the Sunday
 * newsletter.
 *
 * Amazon Associates rules forbid affiliate links in email, so every pick
 * links to a ListenTrueCrime page (the bookshop, a category shelf or a
 * buying guide) and the affiliate links live on that page. The renderer
 * enforces this: only site-relative paths are rendered, anything else
 * (including an amazon.* URL pasted here by mistake) is dropped.
 *
 * To change the picks for an issue, edit the list below (2–3 picks,
 * title + one line + LTC path). To leave the section out of an issue
 * entirely, set BOOKSHOP_SECTION_ENABLED to false — or empty the list —
 * and change it back afterwards. There is no per-issue admin toggle:
 * the newsletter text fields (editor's note / body / conclusion) stay
 * editorial-only so an affiliate block can never be pasted into them
 * without its "Ad" label.
 */

export interface BookshopPick {
  title: string
  description: string
  /** Site-relative LTC path, e.g. '/bookshop/games' or '/blog/best-true-crime-books-2027'. */
  path: string
}

export const BOOKSHOP_SECTION_ENABLED = true

export const BOOKSHOP_PICKS: BookshopPick[] = [
  {
    title: 'Best true crime books of 2027',
    description: 'Our running list of the year’s strongest true crime reads, updated as new titles land.',
    path: '/blog/best-true-crime-books-2027',
  },
  {
    title: 'True crime games and cold case files',
    description: 'Murder mystery games and case-file puzzles for a night in — browse the games shelf.',
    path: '/bookshop/games',
  },
  {
    title: 'Headphones for podcast listening',
    description: 'Over-ears, earbuds and sleep headphones picked for long listening sessions.',
    path: '/bookshop/listening',
  },
]

/** Disclosure shown under the picks, in both the HTML and plain-text email. */
export const BOOKSHOP_DISCLOSURE =
  'Ad — these links go to ListenTrueCrime pages, which contain affiliate links. ' +
  'As an Amazon Associate, ListenTrueCrime earns from qualifying purchases.'
