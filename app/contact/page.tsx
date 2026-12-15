import type { Metadata } from 'next'
import Link from 'next/link'
import { Mail } from 'lucide-react'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { BASE } from '@/lib/seo/config'
import { BUSINESS_ADDRESS, BUSINESS_NAME, CONTACT_EMAIL, OWNER_NAME } from '@/lib/legal'
import { shopEnabled, supportEmail } from '@/lib/shop/config'


export const metadata: Metadata = {
  title: 'Contact',
  description: 'Get in touch with the ListenTrueCrime team.',
  alternates: { canonical: `${BASE}/contact` },
  robots: { index: true, follow: true },
}

export default function ContactPage() {
  return (
    <>
      <Header />
      <main id="main-content" className="pt-24 pb-24">
        <section className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <nav aria-label="Breadcrumb" className="flex items-center justify-center gap-1.5 text-xs text-stone-subtle mb-6">
            <Link href="/" className="hover:text-stone transition-colors">Home</Link>
            <span>/</span>
            <span className="text-stone-muted">Contact</span>
          </nav>

          <h1 className="heading-display text-3xl sm:text-4xl mb-4">Get in touch</h1>
          <p className="text-stone-muted leading-relaxed mb-8">
            Podcast submissions, corrections, review disputes, privacy requests, or anything else —
            we&apos;d like to hear from you.
          </p>
          <p className="text-stone-subtle text-sm mb-8 -mt-4">
            Podcast creator? <Link href="/promote-your-podcast" className="text-crimson hover:underline">List or promote your podcast</Link>.
          </p>

          <div className="card p-8 inline-flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-crimson/10 border border-crimson/20 flex items-center justify-center">
              <Mail size={20} className="text-crimson" />
            </div>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="btn-primary px-6 py-3"
            >
              Email {CONTACT_EMAIL}
            </a>
            {shopEnabled() && (
              <p className="text-stone-muted text-xs max-w-sm">
                <strong className="text-stone">Shop orders:</strong> include your order number and email{' '}
                <a href={`mailto:${supportEmail()}`} className="text-crimson hover:underline">{supportEmail()}</a>.
                See <Link href="/shop/shipping-policy" className="text-crimson hover:underline">shipping</Link> and{' '}
                <Link href="/shop/returns-and-refunds" className="text-crimson hover:underline">returns</Link>.
              </p>
            )}
            <p className="text-stone-subtle text-xs max-w-sm">
              We aim to reply within a few business days. For privacy or data requests, see our{' '}
              <Link href="/privacy" className="text-crimson hover:underline">Privacy Policy</Link>.
            </p>
          </div>

          <div className="mt-10 text-left space-y-4 text-stone-muted text-sm leading-relaxed">
            <h2 className="heading-section text-xl text-stone">What to include</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong className="text-stone">A correction:</strong> the page address, what is wrong and a source if you have one. See our <Link href="/corrections" className="text-crimson hover:underline">Corrections Policy</Link>.</li>
              <li><strong className="text-stone">A podcast listing:</strong> the show&apos;s name and a link to its feed or Apple Podcasts page, and whether you make it.</li>
              <li><strong className="text-stone">You know someone named on the site:</strong> tell us how you are connected and what you would like changed. We look at these first.</li>
              <li><strong className="text-stone">Your data:</strong> the email address you used, and whether you want a copy, a correction or deletion.</li>
              <li><strong className="text-stone">Artwork or copyright:</strong> the image or text concerned, and proof that it is yours.</li>
            </ul>
            <p>If you have information about a crime, please contact the police or, in the UK, Crimestoppers on 0800 555 111. We can&apos;t act on tips.</p>
            <p>{BUSINESS_NAME} is a trading name of {OWNER_NAME}, a sole trader, {BUSINESS_ADDRESS}.</p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
