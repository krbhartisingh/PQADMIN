import { NextResponse } from 'next/server';
import { APIAuthMiddleware } from '../../../../lib/auth-middleware.js';

export const POST = APIAuthMiddleware.optionalAuth(async (request) => {
  try {
    // Get user from middleware if authenticated
    const user = request.user;
    
    // User logout handled silently for security

    const response = NextResponse.json(
      { success: true, message: 'Logout successful' },
      { status: 200 }
    );

    // Clear authentication cookies if they exist
    response.cookies.delete('accessToken');
    response.cookies.delete('refreshToken');
    response.cookies.delete('token');

    // Add cache control headers to prevent caching
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    response.headers.set('Pragma', 'no-cache');

    return response;
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Logout failed' },
      { status: 500 }
    );
  }
}); 