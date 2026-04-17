import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { User, DeletedAccount } from '../../../../../models/index.js';
import { OTPService } from '../../../../../lib/auth-server.js';

export async function POST(request) {
  try {
    const { phone, otp, type = 'login' } = await request.json();

    if (!phone || !otp) {
      return NextResponse.json(
        { success: false, message: 'Phone number and OTP are required' },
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

    // Verify OTP
    const isValidOTP = await OTPService.verifyOTP(phone, otp, type);
    if (!isValidOTP) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired OTP' },
        { status: 400 }
      );
    }

    // For login type, check if user exists
    if (type === 'login') {
      const user = await User.findOne({ phone }).select('-password');
      
      if (!user) {
        return NextResponse.json(
          { success: false, message: 'User not found' },
          { status: 404 }
        );
      }

      // Check if user is active
      if (!user.isActive || user.accountStatus !== 'active') {
        return NextResponse.json(
          { success: false, message: 'Account is inactive' },
          { status: 403 }
        );
      }

      // Update phone verification status
      await User.findByIdAndUpdate(user._id, {
        phoneVerified: true,
        'stats.lastActive': new Date()
      });
    }

    // Clean up OTP after successful verification
    await OTPService.cleanupOTP(phone, type);

    return NextResponse.json({
      success: true,
      message: 'OTP verified successfully',
      data: {
        phone,
        type,
        verified: true
      }
    });

  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'OTP verification failed. Please try again.' },
      { status: 500 }
    );
  }
} 