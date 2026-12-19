import { clerkMiddleware } from '@clerk/nextjs/server'
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server'
import { configured } from './lib/access'
const personalHost = process.env.TERRADEX_PERSONAL_HOST
// Development laptops can drift just beyond Clerk's 5-second default.
// Keep deployed sessions on the SDK's standard expiry checks.
const clerk = clerkMiddleware(
  async (session, request) => {
    if (/^\/sign-(in|up)\/?$/.test(request.nextUrl.pathname)) {
      const { userId } = await session()
      if (userId) return NextResponse.redirect(new URL('/', request.url))
    }
    return NextResponse.next()
  },
  {
    ...(process.env.NODE_ENV === 'development' && { clockSkewInMs: 15_000 }),
    ...(personalHost && { authorizedParties: [`https://${personalHost}`] }),
  },
)
export default function proxy(req: NextRequest, event: NextFetchEvent) {
  return configured() ? clerk(req, event) : NextResponse.next()
}
export const config = {
  matcher: [
    '/((?!_next|voice/|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|svg|woff2?|ico|webmanifest)).*)',
    '/(api)(.*)',
  ],
}
