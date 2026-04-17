import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/mongodb.js';
import { User, Wallet } from '../../../../models/index.js';
import { APIAuthMiddleware } from '../../../../lib/auth-middleware.js';

// Helper function to get user from request with proper JWT validation
async function getUserFromRequest(request) {
  try {
    const user = await APIAuthMiddleware.authenticateUser(request);
    return user;
  } catch (error) {
    console.error('Authentication error:', error.message);
    return null;
  }
}

export async function GET(request) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    // Get user's wallet information
    const wallet = await Wallet.findOne({ userId: user._id });

    // Prepare profile data
    const profileData = {
      id: user._id,
      name: user.name,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      accountStatus: user.accountStatus,
      phoneVerified: user.phoneVerified,
      referralCode: user.referralCode,
      referredBy: user.referredBy,
      preferences: user.preferences,
      stats: user.stats,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };

    // Add wallet information if available
    if (wallet) {
      profileData.wallet = {
        coins: wallet.coins,
        credits: wallet.credits,
        quizGenerationCredits: wallet.quizGenerationCredits,
        totalEarned: wallet.totalEarned,
        totalSpent: wallet.totalSpent,
        subscription: wallet.subscription
      };
    }

    return NextResponse.json({
      success: true,
      data: { profile: profileData },
      message: 'Profile retrieved successfully'
    });

  } catch (error) {
    console.error('Get profile error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to retrieve profile' },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    const { name, preferences } = await request.json();

    // Validate input
    const updateData = {};

    if (name && name.trim()) {
      updateData.name = name.trim();
    }

    if (preferences) {
      // Validate preferences structure
      const validPreferences = {};
      
      if (preferences.language && ['en', 'hi', 'te', 'ta', 'kn', 'ml', 'bn', 'gu', 'mr', 'or', 'pa', 'as'].includes(preferences.language)) {
        validPreferences.language = preferences.language;
      }
      
      if (typeof preferences.notifications === 'boolean') {
        validPreferences.notifications = preferences.notifications;
      }

      if (typeof preferences.emailUpdates === 'boolean') {
        validPreferences.emailUpdates = preferences.emailUpdates;
      }

      if (typeof preferences.darkMode === 'boolean') {
        validPreferences.darkMode = preferences.darkMode;
      }

      if (Object.keys(validPreferences).length > 0) {
        updateData.preferences = { ...user.preferences, ...validPreferences };
      }
    }

    // Update user profile
    const updatedUser = await User.findByIdAndUpdate(
      user._id,
      updateData,
      { new: true, select: '-password' }
    );

    if (!updatedUser) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    // Prepare response data
    const responseData = {
      id: updatedUser._id,
      name: updatedUser.name,
      phone: updatedUser.phone,
      role: updatedUser.role,
      isActive: updatedUser.isActive,
      accountStatus: updatedUser.accountStatus,
      phoneVerified: updatedUser.phoneVerified,
      referralCode: updatedUser.referralCode,
      preferences: updatedUser.preferences,
      stats: updatedUser.stats,
      updatedAt: updatedUser.updatedAt
    };

    return NextResponse.json({
      success: true,
      data: { profile: responseData },
      message: 'Profile updated successfully'
    });

  } catch (error) {
    console.error('Update profile error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update profile' },
      { status: 500 }
    );
  }
} 