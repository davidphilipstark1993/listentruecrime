import type { MetadataRoute } from 'next'
import { BASE } from '@/lib/seo/config'

// Private and transactional paths no crawler should fetch. A crawler obeys
// only the most specific group that names it, so every named group below must
// repeat these rules; otherwise naming a bot would silently re-open them.
const PRIVATE_PATHS = ['/admin/', '/api/', '/auth/', '/advertiser/', '/shop/basket', '/shop/checkout/']

// Search and AI-answer crawlers we explicitly welcome on public content.
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE_PATHS },
      // Explicitly allow beneficial AI crawlers on public pages
      ...AI_CRAWLERS.map(userAgent => ({ userAgent, allow: '/', disallow: PRIVATE_PATHS })),
      // Block indiscriminate scrapers
      { userAgent: 'CCBot', disallow: '/' },
      { userAgent: 'Bytespider', disallow: '/' },
    ],
    sitemap: `${BASE}/sitemap.xml`,
  }
}
