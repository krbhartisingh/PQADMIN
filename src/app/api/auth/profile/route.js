import { NextResponse } from 'next/server';
import { APIAuthMiddleware } from '../../../../lib/auth-middleware.js';

export const GET = APIAuthMiddleware.requireAuth(async (request) => {
  try {
    // User is available from middleware
    const user = request.user;
    
    // Return user profile data
    const profileData = {
      id: user._id,
      name: user.name,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      accountStatus: user.accountStatus,
      joinedAt: user.createdAt,
      lastActive: user.stats?.lastActive
    };

    // Add role-specific data
    if (user.role === 'admin') {
      profileData.adminLevel = user.adminLevel;
      profileData.permissions = user.permissions || [];
    }

    return NextResponse.json({
      success: true,
      user: profileData
    });

  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Failed to fetch profile' },
      { status: 500 }
    );
  }
}); 