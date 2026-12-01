import type { Metadata, Viewport } from 'next'
import { Inter, Playfair_Display } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import { GoogleAnalytics } from '@next/third-parties/google'
import { ExitIntent } from '@/components/newsletter/exit-intent'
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
    'Discover, rate, and review the best true crime podcasts. Expert reviews, community ratings, and curated lists — find your next obsession.',
  authors: [{ name: 'ListenTrueCrime' }],
  creator: 'ListenTrueCrime',
  openGraph: {
    type: 'website',
    locale: 'en_GB',
    url: BASE,
    siteName: 'ListenTrueCrime',
    title: 'ListenTrueCrime — Discover Your Next True Crime Podcast',
    description: 'Discover, rate, and review the best true crime podcasts. Expert reviews, community ratings, and curated lists.',
    images: [{ url: '/og', width: 1200, height: 630, alt: 'ListenTrueCrime' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ListenTrueCrime',
    description: 'Discover your next true crime podcast.',
    images: ['/og'],
  },
  robots: { index: true, follow: true },
  alternates: { canonical: BASE },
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
        {/* Google AdSense: site verification and Auto ads. Plain script (not next/script) so it is in the server-rendered <head>. Publisher ID ca-pub-3492700280933184 (updated 1 Dec 2026; replaces ca-pub-1521157758368352). */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3492700280933184"
          crossOrigin="anonymous"
        />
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
        <GoogleAnalytics gaId="G-9EHFH28GZF" />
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
