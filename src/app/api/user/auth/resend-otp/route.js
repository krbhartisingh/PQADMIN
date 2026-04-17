import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { Otp } from '../../../../../models/index.js';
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

    // Validate type
    if (!['login', 'register'].includes(type)) {
      return NextResponse.json(
        { success: false, message: 'Invalid OTP type' },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if there's an existing OTP request
    const existingOTP = await Otp.findOne({ 
      phone, 
      type,
      isUsed: false,
      expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });

    if (existingOTP) {
      // Check cooldown period (1 minute)
      const timeSinceLastOTP = Date.now() - existingOTP.createdAt.getTime();
      const cooldownPeriod = 60 * 1000; // 1 minute in milliseconds

      if (timeSinceLastOTP < cooldownPeriod) {
        const remainingTime = Math.ceil((cooldownPeriod - timeSinceLastOTP) / 1000);
        return NextResponse.json(
          { 
            success: false, 
            message: `Please wait ${remainingTime} seconds before requesting a new OTP` 
          },
          { status: 429 }
        );
      }
    }

    // Generate and send new OTP
    const result = await OTPService.generateAndSendOTP(phone, type);

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.message || 'Failed to resend OTP' },
        { status: 500 }
      );
    }

    // Mark previous OTPs as expired
    await Otp.updateMany(
      { 
        phone, 
        type,
        isUsed: false,
        _id: { $ne: result.otpId } // Don't expire the newly created OTP
      },
      { isUsed: true }
    );

    return NextResponse.json({
      success: true,
      message: 'OTP resent successfully',
      data: {
        phone,
        type
      }
    });

  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Failed to resend OTP. Please try again.' },
      { status: 500 }
    );
  }
} 