import type { Metadata } from 'next'
import Link from 'next/link'
import { CheckCircle2, Clock } from 'lucide-react'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { getStripe, stripeConfigured } from '@/lib/shop/stripe'
import { formatPence } from '@/lib/promotion/campaigns'
import { isPromotionSession } from '@/lib/promotion/checkout'
import { campaignPackage, PROMOTE_CONTACT_PATH, PROMOTE_PATH } from '@/lib/promotion/packages'

export const metadata: Metadata = {
  title: 'Booking received',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

// Shown after Stripe Checkout. Read-only: the booking is confirmed by the
// signed webhook, never by this page loading.

async function lookup(sessionId: string | undefined) {
  if (!sessionId || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId) || !stripeConfigured()) return null
  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId)
    if (!isPromotionSession(session)) return null
    return {
      paid: session.payment_status === 'paid',
      pkg: campaignPackage(session.metadata?.package ?? ''),
      price: session.amount_total === null ? 'price as agreed' : formatPence(session.amount_total),
      podcast: session.metadata?.podcast_name ?? null,
    }
  } catch {
    return null
  }
}

export default async function PromotionSuccessPage({ searchParams }: { searchParams: { session_id?: string } }) {
  const booking = await lookup(searchParams.session_id)
  const pending = booking && !booking.paid

  return (
    <>
      <Header />
      <main id="main-content" className="pt-24 pb-20">
        <section className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="card p-6 sm:p-10">
            {pending
              ? <Clock size={28} className="text-amber-300 mb-4" aria-hidden="true" />
              : <CheckCircle2 size={28} className="text-emerald-400 mb-4" aria-hidden="true" />}
            <h1 className="heading-display text-3xl sm:text-4xl mb-4">
              {pending ? 'Your payment is processing' : 'Thank you, your booking is in'}
            </h1>
            <p className="text-stone-muted leading-relaxed mb-6">
              {booking?.pkg && booking.podcast
                ? <>We’ve received your booking for <strong className="text-stone">{booking.pkg.name}</strong> ({booking.price}) for <strong className="text-stone">{booking.podcast}</strong>.</>
                : <>We’ve received your booking.</>}{' '}
              {pending
                ? 'Your bank is still confirming the payment. We’ll email you as soon as it clears.'
                : 'A confirmation email is on its way, and Stripe will send your receipt separately.'}
            </p>

            <h2 className="font-serif text-lg text-stone mb-3">What happens next</h2>
            <ol className="space-y-3 text-stone-muted text-sm leading-relaxed list-decimal pl-5 mb-6">
              <li>We check your podcast meets our listing guidelines and, if it isn’t listed yet, add it to the directory.</li>
              <li>We email you to confirm your start date and anything we need, such as artwork or a short description.</li>
              <li>Nothing goes live until we’ve confirmed the dates with you. If we can’t run your promotion, we refund you in full.</li>
            </ol>
            <p className="text-stone-subtle text-xs leading-relaxed mb-8">
              Promoted placements are always labelled as promoted, and paying for promotion never affects our reviews or ratings.
              {booking?.pkg?.billing === 'monthly' && ' This renews monthly. You can cancel at any time from the private page linked in your confirmation email.'}
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link href={PROMOTE_CONTACT_PATH} className="btn-primary px-6 py-3 justify-center">Ask a question</Link>
              <Link href={PROMOTE_PATH} className="btn-outline px-6 py-3 justify-center">Back to promotion options</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
