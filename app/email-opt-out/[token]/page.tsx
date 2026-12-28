import type { Metadata } from 'next'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { OptOutButton } from '@/components/promotion/opt-out-button'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Email preferences', robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default function EmailOptOutPage({ params }: { params: { token: string } }) {
  return (
    <>
      <Header />
      <main id="main-content" className="pt-24 pb-20 max-w-xl mx-auto px-4 sm:px-6">
        <h1 className="heading-display text-3xl mb-4">Stop emails about promotion</h1>
        <p className="text-stone-muted mb-6">We won’t email you again about advertising or promoting a podcast. This doesn’t affect a booking you’ve made or the Sunday newsletter, which has its own unsubscribe link.</p>
        <OptOutButton token={params.token} />
      </main>
      <Footer />
    </>
  )
}
