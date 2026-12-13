import { BookshopPage, bookshopMetadata } from '@/components/affiliates/bookshop-page'

export const revalidate = 3600

export const metadata = bookshopMetadata({
  title: 'True Crime Books',
  description:
    'True crime books worth reading — investigations, memoirs and courtroom accounts, from new releases to the classics that still hold up.',
  path: '/bookshop/books',
})

export default async function BookshopBooksPage() {
  return (
    <BookshopPage
      title="True Crime Books"
      description="True crime books worth reading — investigations, memoirs and courtroom accounts, from new releases to the classics that still hold up."
      path="/bookshop/books"
      crumbs={[{ label: 'True Crime Books' }]}
      intro={[
        'A podcast can carry a case for ten hours and still leave things out. A book has the space for the documents, the dead ends and the people the episode only had a minute for. This shelf is the books our guides return to: reported investigations, memoirs, and courtroom accounts that have stood up to years of readers and later reporting.',
        'We do not list a book here because it is new. New releases get their own section in our yearly guide, and a book only earns a place on the main shelf once readers and later reporting have had time to challenge it. Where a book has a known problem — a disputed claim, an author with an axe to grind — our guides say so, and the shelf follows the guides.',
      ]}
      pageKey="bookshop-books"
      placement="bookshop-books"
      sections={[
        {
          heading: 'New releases',
          body: 'Each year brings a small number of books genuinely worth your attention, and a much larger number that are not. Our yearly round-up only lists a book as a new release when the publisher confirms a first publication date in that year.',
          href: '/blog/best-true-crime-books-2027',
          linkLabel: 'Best true crime books 2027',
        },
        {
          heading: 'Reading on Kindle',
          body: 'If you read on an e-reader, the same books travel well — and a Kindle makes it easy to look up legal terms, search back through a timeline, or carry a dozen long investigations on a single trip.',
          href: '/blog/best-true-crime-books-on-kindle',
          linkLabel: 'Best true crime books on Kindle',
        },
      ]}
    />
  )
}
