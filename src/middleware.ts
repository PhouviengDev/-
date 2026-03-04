
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Middleware to handle initial entry redirection.
 * It only handles the root path to direct users to the right starting point.
 * Page-level protection is handled by the client-side AuthGuard to avoid redirect loops
 * caused by Firebase Auth initialization delays.
 */
export function middleware(request: NextRequest) {
  const isAuthenticated = request.cookies.has('__session');
  const { pathname } = request.nextUrl;

  // Only handle the root path redirect
  if (pathname === '/') {
    return NextResponse.redirect(new URL(isAuthenticated ? '/home' : '/welcome', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, etc.)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
