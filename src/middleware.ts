
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Middleware to handle initial entry redirection.
 * It handles the root path and provides basic route protection.
 * Client-side AuthGuard handles the heavy lifting to avoid loops with Firebase initialization.
 */
export function middleware(request: NextRequest) {
  const isAuthenticated = request.cookies.has('__session');
  const { pathname } = request.nextUrl;

  // 1. Handle root path explicitly to direct users to the right starting point
  if (pathname === '/') {
    const url = request.nextUrl.clone();
    url.pathname = isAuthenticated ? '/home' : '/welcome';
    return NextResponse.redirect(url);
  }

  // 2. We keep other routes permissive here because the client-side AuthGuard 
  // is the definitive authority for Firebase state. This prevents "ping-pong" loops 
  // if the session cookie and Firebase auth state are temporarily out of sync.
  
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
