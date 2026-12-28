import { SOCIAL_PROFILES } from '@/lib/seo/social-profiles'

// One cleaned value for the whole site: the production env var carries a stray
// trailing backslash-n, which leaked into breadcrumb and ItemList URLs on /best/*.
import { BASE } from '@/lib/seo/config'

export { BASE }

export function canonicalUrl(path: string) {
  return `${BASE}${path}`
}

export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'ListenTrueCrime',
  url: BASE,
  logo: { '@type': 'ImageObject', url: `${BASE}/logo.png` },
  ...(SOCIAL_PROFILES.length > 0 && { sameAs: [...SOCIAL_PROFILES] }),
  description: 'The best destination for discovering, rating, and discussing true crime podcasts. Research-based guides, listener ratings, and curated recommendations.',
}

export const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'ListenTrueCrime',
  url: BASE,
  potentialAction: {
    '@type': 'SearchAction',
    target: { '@type': 'EntryPoint', urlTemplate: `${BASE}/browse?q={search_term_string}` },
    'query-input': 'required name=search_term_string',
  },
}

export function breadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  }
}

export function faqSchema(items: Array<{ q: string; a: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }
}
