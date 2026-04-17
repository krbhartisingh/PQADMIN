import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { User, DeletedAccount } from '../../../../../models/index.js';
import { OTPService, AuthService } from '../../../../../lib/auth-server.js';

export async function POST(request) {
  try {
    const { phone, otp } = await request.json();

    if (!phone || !otp) {
      return NextResponse.json(
        { success: false, message: 'Phone number and OTP are required' },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if phone number is in deleted accounts
    const deletedAccount = await DeletedAccount.findOne({ phoneNumber: phone });
    if (deletedAccount) {
      return NextResponse.json(
        { success: false, message: 'Your account has been deleted based on your concern.' },
        { status: 403 }
      );
    }

    // Verify OTP
    const isValidOTP = await OTPService.verifyOTP(phone, otp, 'login');
    if (!isValidOTP) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired OTP' },
        { status: 400 }
      );
    }

    // Find user
    let user = await User.findOne({ phone }).select('-password');
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found. Please register first.' },
        { status: 404 }
      );
    }

    // Check if user is active
    if (!user.isActive || user.accountStatus !== 'active') {
      return NextResponse.json(
        { success: false, message: 'Account is inactive. Please contact support.' },
        { status: 403 }
      );
    }

    // Update last active
    await User.findByIdAndUpdate(user._id, {
      'stats.lastActive': new Date(),
      phoneVerified: true
    });

    // Clean up OTP
    await OTPService.cleanupOTP(phone, 'login');

    // Generate JWT token
    const tokens = AuthService.generateTokens(user);

    // Return user data (excluding sensitive information)
    const userData = {
      id: user._id,
      name: user.name,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      accountStatus: user.accountStatus,
      phoneVerified: user.phoneVerified,
      referralCode: user.referralCode,
      preferences: user.preferences,
      stats: user.stats,
      createdAt: user.createdAt
    };

    return NextResponse.json({
      success: true,
      data: { 
        user: userData,
        token: tokens.accessToken,
        refreshToken: tokens.refreshToken
      },
      message: 'Login successful'
    });

  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Login failed. Please try again.' },
      { status: 500 }
    );
  }
} 