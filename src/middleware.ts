
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Middleware to handle route protection and redirection.
 * This function checks for a '__session' cookie to determine if a user is authenticated.
 */
export function middleware(request: NextRequest) {
  const isAuthenticated = request.cookies.has('__session');
  const { pathname } = request.nextUrl;

  // 1. If authenticated and trying to access the login page or root, go to home
  if (isAuthenticated && (pathname === '/welcome' || pathname === '/')) {
    return NextResponse.redirect(new URL('/home', request.url));
  }

  // 2. If NOT authenticated and trying to access ANY route other than /welcome, go to /welcome
  if (!isAuthenticated && pathname !== '/welcome') {
    return NextResponse.redirect(new URL('/welcome', request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Match all request paths except for the ones starting with:
  // - _next/static (static files)
  // - _next/image (image optimization files)
  // - favicon.ico (favicon file)
  // - public files (images, etc.)
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
