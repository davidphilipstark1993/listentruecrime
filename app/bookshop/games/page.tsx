import { BookshopPage, bookshopMetadata } from '@/components/affiliates/bookshop-page'

export const revalidate = 3600

export const metadata = bookshopMetadata({
  title: 'True Crime Games',
  description:
    'Murder mystery and cold case games for an evening in — solve-it-yourself cases, from party games to single-player case files.',
  path: '/bookshop/games',
})

export default async function BookshopGamesPage() {
  return (
    <BookshopPage
      title="True Crime Games"
      description="Murder mystery and cold case games for an evening in — solve-it-yourself cases, from party games to single-player case files."
      path="/bookshop/games"
      crumbs={[{ label: 'Games' }]}
      intro={[
        'Not every true crime fan wants another documentary. Some want to work the case themselves. This shelf brings together the two kinds of game our guides cover: murder mystery games built for a group, and cold case files made to be worked through alone, evidence by evidence.',
        'A good game in this genre respects the same things a good podcast does: a coherent timeline, clues that reward attention rather than guesswork, and an ending that holds together once you know the answer. Our guides play through before recommending, and say plainly where a game leans on gimmicks instead of deduction.',
      ]}
      pageKey="bookshop-games"
      placement="bookshop-games"
      sections={[
        {
          heading: 'Murder mystery games',
          body: 'Built for a group around a table: roles to play, suspects to interrogate and a reveal at the end of the night. Our guide covers the ones that work for adults — including which need a confident host and which run themselves.',
          href: '/blog/best-murder-mystery-games-for-adults',
          linkLabel: 'Best murder mystery games for adults',
        },
        {
          heading: 'Cold case file games',
          body: 'A box of evidence and a case gone cold. These are slower, quieter games — best played alone or in a pair, working through documents, photos and witness statements until the picture forms.',
          href: '/blog/best-cold-case-file-games',
          linkLabel: 'Best cold case file games',
        },
      ]}
    />
  )
}
