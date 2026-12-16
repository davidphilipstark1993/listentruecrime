import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { sanitizeEnv } from '@/lib/utils'
import { lookupRedirect } from '@/lib/redirects'
import { removedPodcastSlug, GONE_HTML } from '@/lib/seo/removed-podcasts'

export async function middleware(request: NextRequest) {
  // Admin-managed 301s (Admin > Redirects)
  const managedTarget = await lookupRedirect(request.nextUrl.pathname)
  if (managedTarget) {
    return NextResponse.redirect(new URL(managedTarget, request.url), 301)
  }

  // Listings removed as not a real true crime podcast: 410 so they leave the index for good
  if (removedPodcastSlug(request.nextUrl.pathname)) {
    return new NextResponse(GONE_HTML, { status: 410, headers: { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex' } })
  }

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    sanitizeEnv(process.env.NEXT_PUBLIC_SUPABASE_URL!),
    sanitizeEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!),
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  // Protect admin routes
  if (request.nextUrl.pathname.startsWith('/admin')) {
    if (!user) {
      // Redirect to the noindexed, robots-disallowed /auth/login rather than
      // an indexable marketing URL — an unauthenticated crawl of /admin must
      // never resolve to homepage content at a distinct, indexable address.
      const loginUrl = new URL('/auth/login', request.url)
      loginUrl.searchParams.set('redirect', request.nextUrl.pathname)
      return NextResponse.redirect(loginUrl)
    }

    // Check admin status
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single()

    if (!profile?.is_admin) {
      return NextResponse.redirect(new URL('/', request.url))
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|auth/callback|auth/error|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
