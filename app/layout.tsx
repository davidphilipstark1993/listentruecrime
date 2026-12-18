import type { Metadata, Viewport } from 'next'
import { Inter, Playfair_Display } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import { ExitIntent } from '@/components/newsletter/exit-intent'
import { ConsentDefaults } from '@/components/consent/consent-defaults'
import { ConsentManager } from '@/components/consent/consent-manager'
import { AdPageGuard } from '@/components/adsense/ad-page-guard'
import { PageviewBeacon } from '@/components/analytics/pageview-beacon'
import { ADSENSE_CLIENT, googleCmpEnabled } from '@/lib/adsense/config'
import '@/app/globals.css'

import { BASE } from '@/lib/seo/config'
import { SOCIAL_PROFILES } from '@/lib/seo/social-profiles'

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
})

const playfairDisplay = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  // No italic face: no serif text on the site is set in italic, and dropping
  // it saves a preloaded font file on every first visit.
  style: ['normal'],
  variable: '--font-playfair',
  display: 'swap',
})

// Mobile browser chrome (Android address bar, iOS PWA) matches the dark
// site background; form controls and scrollbars render in dark mode.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#050507',
  colorScheme: 'dark',
}

export const metadata: Metadata = {
  metadataBase: new URL(BASE),
  title: {
    default: 'ListenTrueCrime — Discover Your Next True Crime Podcast',
    template: '%s | ListenTrueCrime',
  },
  description:
    'Discover, rate, and review the best true crime podcasts. Research-based guides, listener ratings, and curated lists — find your next obsession.',
  authors: [{ name: 'ListenTrueCrime' }],
  creator: 'ListenTrueCrime',
  // Never put a canonical, og:url, or an openGraph/twitter title, description or
  // image-specific text here: every route without its own would inherit the
  // homepage's (that is how 128 pages came to share og:url = the homepage).
  // Next fills og/twitter titles and descriptions from each page's own metadata.
  // lib/seo/route-metadata.test.ts guards this.
  openGraph: {
    type: 'website',
    locale: 'en_GB',
    siteName: 'ListenTrueCrime',
    images: [{ url: '/og', width: 1200, height: 630, alt: 'ListenTrueCrime' }],
  },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
}

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'ListenTrueCrime',
  url: BASE,
  description: 'Discover, rate, and review the best true crime podcasts.',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${BASE}/browse?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
}

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'ListenTrueCrime',
  url: BASE,
  logo: {
    '@type': 'ImageObject',
    url: `${BASE}/icon.png`,
    width: 1254,
    height: 1254,
  },
  ...(SOCIAL_PROFILES.length > 0 && { sameAs: [...SOCIAL_PROFILES] }),
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`dark ${inter.variable} ${playfairDisplay.variable}`}>
      <head>
        {/* Consent defaults must run before any Google tag. */}
        <ConsentDefaults />
        {/* Proves to AdSense who owns the site. Loads nothing: ad code is added per page by <AdCode>. */}
        <meta name="google-adsense-account" content={ADSENSE_CLIENT} />
      </head>
      <body className="antialiased">
        <a href="#main-content" className="skip-link">Skip to content</a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        {children}
        <ExitIntent />
        <AdPageGuard />
        <PageviewBeacon />
        <ConsentManager gaId="G-9EHFH28GZF" googleCmp={googleCmpEnabled()} />
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#1a1a23',
              color: '#f2f2f5',
              border: '1px solid rgba(255,255,255,0.08)',
              fontSize: '14px',
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#1a1a23' } },
            error:   { iconTheme: { primary: '#be123c', secondary: '#1a1a23' } },
          }}
        />
      </body>
    </html>
  )
}
