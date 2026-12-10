import { BookshopPage, bookshopMetadata } from '@/components/affiliates/bookshop-page'

export const revalidate = 3600

export const metadata = bookshopMetadata({
  title: 'True Crime Audiobooks',
  description:
    'True crime audiobooks for walks, commutes and long drives — the strongest listens, including titles narrated by their authors.',
  path: '/bookshop/audiobooks',
})

export default async function BookshopAudiobooksPage() {
  return (
    <BookshopPage
      title="True Crime Audiobooks"
      description="True crime audiobooks for walks, commutes and long drives — the strongest listens, including titles narrated by their authors."
      path="/bookshop/audiobooks"
      crumbs={[{ label: 'Audiobooks' }]}
      intro={[
        'Some true crime books work better heard than read. A memoir narrated by its author carries a weight the page cannot, and a long investigation can fill a commute or a walk in a way that makes the hours disappear. This shelf is for listeners first: audiobooks of the books our guides recommend, where we have confirmed an audio edition exists.',
        'We only link an audiobook once we have checked it is a real edition, not an automated reading or an abridgement dressed up as the full book. Where a book on our main shelf also has an audio edition, you will find it noted underneath that book.',
      ]}
      pageKey="bookshop-audiobooks"
      placement="bookshop-audiobooks"
      sections={[
        {
          heading: 'Listening on Audible',
          body: 'Our Audible round-up covers the audiobooks we have actually checked — which titles are worth the credit, which narrators carry a long book, and where a print edition is the better choice.',
          href: '/blog/best-true-crime-audiobooks-on-audible',
          linkLabel: 'Best true crime audiobooks on Audible',
        },
      ]}
    />
  )
}
