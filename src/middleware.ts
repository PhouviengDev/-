import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// This function can be marked `async` if using `await` inside
export function middleware(request: NextRequest) {
  // Assuming the user is unauthenticated if there's no session cookie
  // You might need to adjust this based on your actual auth implementation
  const isAuthenticated = request.cookies.has('__session');

  const { pathname } = request.nextUrl;

  // If user is authenticated and at the root, redirect to /home
  if (isAuthenticated && pathname === '/') {
    return NextResponse.redirect(new URL('/home', request.url));
  }

  // If user is not authenticated and trying to access a protected route (or root), redirect to /welcome
  if (!isAuthenticated && pathname !== '/welcome') {
     // If they are at the root, redirect them to welcome
     if (pathname === '/') {
        return NextResponse.redirect(new URL('/welcome', request.url));
     }
  }

  return NextResponse.next();
}

// See "Matching Paths" below to learn more
export const config = {
  // Match all request paths except for the ones starting with:
  // - _next/static (static files)
  // - _next/image (image optimization files)
  // - favicon.ico (favicon file)
  // - public files
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
