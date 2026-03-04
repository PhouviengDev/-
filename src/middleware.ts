
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Middleware to handle route protection.
 * Only redirects unauthenticated users away from protected routes.
 * The client-side AuthGuard handles moving authenticated users from /welcome to /home.
 */
export function middleware(request: NextRequest) {
  const isAuthenticated = request.cookies.has('__session');
  const { pathname } = request.nextUrl;

  // 1. Root path handling: send to /home if possible, otherwise let next handle it (which goes to /welcome)
  if (pathname === '/') {
    return NextResponse.redirect(new URL(isAuthenticated ? '/home' : '/welcome', request.url));
  }

  // 2. Protected routes: redirect to welcome if not authenticated
  // Matches all routes except /welcome, static files, and images
  if (!isAuthenticated && pathname !== '/welcome') {
    return NextResponse.redirect(new URL('/welcome', request.url));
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
