import { BookshopPage, bookshopMetadata } from '@/components/affiliates/bookshop-page'

export const revalidate = 3600

export const metadata = bookshopMetadata({
  title: 'Listening Gear',
  description:
    'Headphones, earbuds and microphones for true crime listening — comfortable, clear and quiet enough to let the story do the work.',
  path: '/bookshop/listening',
})

export default async function BookshopListeningPage() {
  return (
    <BookshopPage
      title="Listening Gear"
      description="Headphones, earbuds and microphones for true crime listening — comfortable, clear and quiet enough to let the story do the work."
      path="/bookshop/listening"
      crumbs={[{ label: 'Listening Gear' }]}
      intro={[
        'Spoken word is forgiving in a way music is not. A narrator does not need the widest soundstage or the deepest bass — they need to be clear, steady and easy to follow for an hour at a time. This shelf is the gear our guides recommend for people who listen a lot: at home, on the move, or in bed.',
        'Comfort matters more than specifications here. The right headphones are the ones you will actually wear for a full episode, and the right microphone is the one that makes a beginner sound like they know what they are doing. Our guides start from that, and say plainly where a cheaper option is the honest choice.',
      ]}
      pageKey="bookshop-listening"
      placement="bookshop-listening"
      sections={[
        {
          heading: 'Headphones',
          body: 'For long listening sessions at home or on the move. Our guide covers what actually matters for podcasts — comfort over hours, clear voices, and noise cancelling that is good enough for a train without paying flagship prices for it.',
          href: '/blog/best-headphones-for-listening-to-podcasts',
          linkLabel: 'Best headphones for listening to podcasts',
        },
        {
          heading: 'Earbuds',
          body: 'Including sleep earbuds for listeners who fall asleep to a final episode — small, flat-fitting buds that do not dig in when your head is on the pillow. Covered in the headphones guide.',
          href: '/blog/best-headphones-for-listening-to-podcasts',
          linkLabel: 'Best headphones for listening to podcasts',
        },
        {
          heading: 'Microphones',
          body: 'For listeners who want to start recording themselves — whether that means a podcast of their own or simply better sound on calls. Our guide starts with the simplest setups and explains what each upgrade actually buys you.',
          href: '/blog/best-podcast-microphones-for-beginners',
          linkLabel: 'Best podcast microphones for beginners',
        },
      ]}
    />
  )
}
