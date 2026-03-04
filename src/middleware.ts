
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Middleware to handle route protection and redirection.
 * This version is designed to prevent redirect loops by only enforcing
 * protection on private routes, leaving "logged-in" redirects to the client.
 */
export function middleware(request: NextRequest) {
  const isAuthenticated = request.cookies.has('__session');
  const { pathname } = request.nextUrl;

  // 1. Only redirect to /welcome if the user is NOT authenticated 
  // and is trying to access a protected route.
  if (!isAuthenticated && pathname !== '/welcome' && pathname !== '/') {
    return NextResponse.redirect(new URL('/welcome', request.url));
  }

  // Note: We deliberately DO NOT redirect from /welcome to /home here.
  // This prevents infinite loops if the session cookie is stale but the 
  // Firebase Auth state is actually logged out.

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
