import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { connectDB } from '../../../../lib/mongodb.js';
import { User, DeletedAccount } from '../../../../models/index.js';
import { OTPService } from '../../../../lib/auth-server.js';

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

    // Verify OTP using your existing OTP service
    try {
      await OTPService.verifyOTP(phone, otp, 'login');
    } catch (error) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 400 }
      );
    }

    // Check if user exists and is verified
    const user = await User.findOne({ 
      phone: phone, 
      isActive: true,
      accountStatus: 'active',
      phoneVerified: true
    });
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found or not verified. Please register first.' },
        { status: 404 }
      );
    }

    // Update last login
    await User.findByIdAndUpdate(user._id, {
      'stats.lastActive': new Date(),
      lastLogin: new Date()
    });

    // Create JWT token with role information
    const tokenPayload = {
      userId: user._id,
      phone: user.phone,
      name: user.name,
      role: user.role || 'user',
      walletId: user.walletId || null
    };

    if (!process.env.JWT_SECRET) {
      return NextResponse.json(
        { success: false, message: 'Server configuration error' },
        { status: 500 }
      );
    }

    const token = jwt.sign(
      tokenPayload,
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    // Prepare user data based on role
    const userResponse = {
      id: user._id,
      name: user.name,
      phone: user.phone,
      role: user.role || 'user',
      joinedAt: user.createdAt,
      lastLogin: new Date()
    };

    // Add role-specific data
    if (user.role === 'admin') {
      userResponse.permissions = user.permissions || ['user_management', 'quiz_management', 'analytics'];
      userResponse.adminLevel = user.adminLevel || 'full';
    } else {
      userResponse.walletId = user.walletId;
      userResponse.referralCode = user.referralCode;
      userResponse.totalQuizzes = user.stats?.totalQuizzes || 0;
      userResponse.totalEarnings = user.stats?.totalEarnings || 0;
    }

    return NextResponse.json({
      success: true,
      message: 'Login successful',
      user: userResponse,
      token: token,
      redirectTo: user.role === 'admin' ? '/admin' : '/dashboard'
    });

  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
} 