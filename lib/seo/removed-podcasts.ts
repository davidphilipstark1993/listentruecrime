// Listings removed after the December 2026 verification because they are not a real true crime
// podcast (no such show, a TV series, or not true crime). They answer 410 Gone so search engines
// drop them; listings we could not verify are unpublished (404) and kept for review instead.
// Edge-safe: imported by middleware.
import removed from '@/data/verification/removed-podcasts.json'

const REMOVED = new Set<string>(removed as string[])

/** The removed slug a path points at, for /podcasts/<slug> and /podcasts-like/<slug>. */
export function removedPodcastSlug(pathname: string): string | null {
  const m = pathname.match(/^\/podcasts(?:-like)?\/([a-z0-9-]+)\/?$/)
  return m && REMOVED.has(m[1]) ? m[1] : null
}

export const GONE_HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Listing removed | ListenTrueCrime</title>
<style>body{font-family:system-ui,sans-serif;background:#0f0f10;color:#e7e5e4;max-width:36rem;margin:15vh auto;padding:0 1.5rem;line-height:1.6}a{color:#e11d48}</style></head>
<body><h1>This listing has been removed</h1><p>When we checked our directory against podcast feeds and directories, we could not find a true crime podcast matching this listing, so we took it down.</p>
<p><a href="/podcasts">Browse every podcast we list</a> or read <a href="/how-we-review">how we check shows</a>.</p></body></html>`
