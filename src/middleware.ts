
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Middleware to handle route protection and redirection.
 * Serves as the primary authority for server-side authentication state.
 */
export function middleware(request: NextRequest) {
  const isAuthenticated = request.cookies.has('__session');
  const { pathname } = request.nextUrl;

  // 1. Explicitly handle the root path redirect to avoid blank page flashes
  if (pathname === '/') {
    return NextResponse.redirect(new URL(isAuthenticated ? '/home' : '/welcome', request.url));
  }

  // 2. Only redirect to /welcome if the user is NOT authenticated 
  // and is trying to access a protected route.
  if (!isAuthenticated && pathname !== '/welcome') {
    return NextResponse.redirect(new URL('/welcome', request.url));
  }

  // 3. If authenticated, prevent access to the welcome page (redirect to home)
  if (isAuthenticated && pathname === '/welcome') {
    return NextResponse.redirect(new URL('/home', request.url));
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
