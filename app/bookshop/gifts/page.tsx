import { BookshopPage, bookshopMetadata } from '@/components/affiliates/bookshop-page'
import { shopEnabled } from '@/lib/shop/config'

export const revalidate = 3600

export const metadata = bookshopMetadata({
  title: 'True Crime Gifts',
  description:
    'Gifts for the true crime fan in your life — books, audiobooks and games under £20 and under £50.',
  path: '/bookshop/gifts',
})

export default async function BookshopGiftsPage() {
  return (
    <BookshopPage
      title="True Crime Gifts"
      description="Gifts for the true crime fan in your life — books, audiobooks and games under £20 and under £50."
      path="/bookshop/gifts"
      crumbs={[{ label: 'Gifts' }]}
      intro={[
        'Buying for a true crime fan is easier than it looks: they almost always have a next book, a next listen, or a case they are halfway through. This shelf gathers the gifts our guides recommend, grouped by budget rather than by format.',
        'Prices change often on the retailer side, so we do not print them here — check the retailer page before you buy. What does not change is the recommendation itself: everything on this shelf is something our guides stand behind, not something chosen to fill a price bracket.',
      ]}
      pageKey="bookshop-gifts"
      placement="bookshop-gifts"
      sections={[
        {
          heading: 'Under £20',
          body: 'A paperback that has held up for years, a single case-file game, or a month of listening. Small gifts work best when they match what the person is already into — a cold case fan will get more from a case file than from a generic bestseller.',
        },
        {
          heading: 'Under £50',
          body: 'Room for a hardback, a boxed game set, or a pair of headphones that makes long listening sessions comfortable. If you are buying for someone who listens every day, the listening gear on our sister shelf is usually the gift that gets used most.',
          href: '/bookshop/listening',
          linkLabel: 'Listening gear',
        },
        // Our own merch, only while the shop is switched on
        ...(shopEnabled()
          ? [{
              heading: 'ListenTrueCrime Merch',
              body: 'Original true crime sweatshirts, t-shirts and mugs designed for late-night listeners — printed to order and shipped directly from our own shop.',
              href: '/shop',
              linkLabel: 'Browse the ListenTrueCrime Shop',
            }]
          : []),
      ]}
    />
  )
}
