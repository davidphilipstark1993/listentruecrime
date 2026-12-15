import { NextResponse, type NextRequest } from 'next/server'
import { consentRequired } from '@/lib/consent/config'

// Tells the browser whether this visitor's location needs a consent prompt. The
// country comes from Vercel's edge header; it is used for this answer and not stored.
export const dynamic = 'force-dynamic'

export function GET(request: NextRequest) {
  return NextResponse.json(
    { required: consentRequired(request.headers.get('x-vercel-ip-country')) },
    { headers: { 'Cache-Control': 'private, max-age=3600' } },
  )
}
