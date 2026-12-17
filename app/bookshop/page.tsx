import { BookshopPage, bookshopMetadata } from '@/components/affiliates/bookshop-page'
import { NewsletterBox } from '@/components/newsletter/newsletter-box'
import { getFeaturedAffiliateProducts } from '@/lib/affiliates/queries'

export const revalidate = 3600

export const metadata = bookshopMetadata({
  title: 'The Bookshop',
  description:
    'Books, audiobooks, games and listening gear for true crime fans — the reading and listening we recommend, all in one place.',
  path: '/bookshop',
})

export default async function BookshopPageRoute() {
  const featured = await getFeaturedAffiliateProducts()
  return (
    <BookshopPage
      title="The Bookshop"
      description="Books, audiobooks, games and listening gear for true crime fans — the reading and listening we recommend, all in one place."
      path="/bookshop"
      crumbs={[{ label: 'The Bookshop' }]}
      intro={[
        'ListenTrueCrime started as a way to find the next podcast worth your time. But a good case rarely ends when the episode does. The books on this shelf are the ones our guides keep coming back to: investigations that had room to breathe, memoirs written by the people who lived them, and courtroom accounts that show how a verdict was actually reached.',
        'Everything here is something we would point a listener towards anyway. If you buy through a link on this page, we may earn a commission at no extra cost to you — it does not change what we recommend, and we do not take payment to place a title here.',
        'Start with a shelf below, or go straight to one of our buying guides. Each guide explains what we checked before recommending anything, and what the honest drawbacks are.',
      ]}
      pageKey="bookshop"
      placement="bookshop-hub"
      extraProducts={featured}
      extraHeading="Featured"
      newsletter={
        <NewsletterBox
          source="bookshop"
          headline="Never run out of something to listen to"
          body="Five hand-picked true crime podcasts every Sunday, plus the best true crime books from the bookshop. Free, unsubscribe any time."
          button="Get this Sunday's five"
          className="mt-12"
        />
      }
      showCategories
      showGuides
    />
  )
}
