import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { User, DeletedAccount } from '../../../../../models/index.js';
import { OTPService } from '../../../../../lib/auth-server.js';

export async function POST(request) {
  try {
    const { phone, type = 'login' } = await request.json();

    if (!phone) {
      return NextResponse.json(
        { success: false, message: 'Phone number is required' },
        { status: 400 }
      );
    }

    // Validate phone format (basic validation)
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    if (!phoneRegex.test(phone)) {
      return NextResponse.json(
        { success: false, message: 'Invalid phone number format' },
        { status: 400 }
      );
    }

    // Validate type
    if (!['login', 'register'].includes(type)) {
      return NextResponse.json(
        { success: false, message: 'Invalid OTP type' },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if phone number is in deleted accounts (for both login and register)
    const deletedAccount = await DeletedAccount.findOne({ phoneNumber: phone });
    if (deletedAccount) {
      return NextResponse.json(
        { success: false, message: 'Your account has been deleted based on your concern.' },
        { status: 403 }
      );
    }

    // Check user existence based on type
    const existingUser = await User.findOne({ phone });
    
    if (type === 'login') {
      if (!existingUser) {
        return NextResponse.json(
          { success: false, message: 'User not found. Please register first.' },
          { status: 404 }
        );
      }

      // Enhanced user verification for login
      if (!existingUser.isActive || existingUser.accountStatus !== 'active') {
        return NextResponse.json(
          { success: false, message: 'Account is inactive. Please contact support.' },
          { status: 403 }
        );
      }

      // Prevent admin users from using user login
      if (existingUser.role === 'admin') {
        return NextResponse.json(
          { success: false, message: 'Admin users must login through admin panel.' },
          { status: 403 }
        );
      }

      // Check if phone is verified (additional security)
      if (!existingUser.phoneVerified) {
        return NextResponse.json(
          { success: false, message: 'Phone number not verified. Please complete registration first.' },
          { status: 403 }
        );
      }

      // Check if account is not suspended or deleted
      if (existingUser.accountStatus === 'suspended') {
        return NextResponse.json(
          { success: false, message: 'Account is suspended. Please contact support.' },
          { status: 403 }
        );
      }

      if (existingUser.accountStatus === 'deleted') {
        return NextResponse.json(
          { success: false, message: 'Account has been deleted. Please register again.' },
          { status: 403 }
        );
      }
    }

    if (type === 'register' && existingUser) {
      return NextResponse.json(
        { success: false, message: 'User already exists. Please login instead.' },
        { status: 400 }
      );
    }

    // Generate and send OTP
    const result = await OTPService.generateAndSendOTP(phone, type);

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message || 'Failed to send OTP' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully',
      data: {
        phone,
        type
      }
    });

  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Failed to send OTP. Please try again.' },
      { status: 500 }
    );
  }
} 