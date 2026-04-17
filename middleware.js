import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';

export default withAuth(
  function middleware(request) {
    const { pathname } = request.nextUrl;
    const { token } = request.nextauth;

    // Allow public routes
    const publicRoutes = ['/', '/login', '/admin-setup'];
    const isPublicRoute = publicRoutes.some(route => 
      pathname === route || pathname.startsWith(route)
    );

    if (isPublicRoute) {
      return NextResponse.next();
    }

    // Protect admin routes and API routes
    if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
      if (!token) {
        // Redirect to login if no session
        return NextResponse.redirect(new URL('/login', request.url));
      }

      // For admin API routes, return 401 if no session
      if (pathname.startsWith('/api/admin')) {
        if (!token) {
          return new NextResponse(
            JSON.stringify({ success: false, message: 'Authentication required' }),
            { status: 401, headers: { 'Content-Type': 'application/json' } }
          );
        }
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl;

        // Allow public routes without authentication
        const publicRoutes = ['/', '/login', '/admin-setup'];
        const isPublicRoute = publicRoutes.some(route => 
          pathname === route || pathname.startsWith(route)
        );

        if (isPublicRoute) {
          return true;
        }

        // For protected routes, require authentication
        if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
          return !!token;
        }

        // Allow other routes
        return true;
      },
    },
  }
);

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - _vercel (Vercel internals)
     * - api/auth (NextAuth API routes)
     */
    '/((?!_next/static|_next/image|favicon.ico|_vercel|api/auth).*)',
  ],
}; 