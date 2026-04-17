import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { User } from '../../../../../models/index.js';
import { AuthService, OTPService } from '../../../../../lib/auth-server.js';
import { AuthServiceAPI } from '../../../../../services/authService.js';

export async function POST(request) {
  try {
    const { phone } = await request.json();

    if (!phone) {
      return NextResponse.json(
        { success: false, message: 'Phone number is required' },
        { status: 400 }
      );
    }

    await connectDB();
    
    const sanitizedPhone = AuthService.sanitizePhone(phone);
    
    if (!AuthService.validatePhone(sanitizedPhone)) {
      return NextResponse.json(
        { success: false, message: 'Invalid phone number format' },
        { status: 400 }
      );
    }

    // Check if user exists and is a regular user (not admin)
    const user = await User.findOne({ 
      phone: sanitizedPhone, 
      accountStatus: 'active',
      phoneVerified: true,
      role: 'user' // Only regular users can delete accounts
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found or admin accounts cannot be deleted' },
        { status: 404 }
      );
    }

    // Generate OTP
    const otp = AuthService.generateOTP();
    
    // Store OTP in database
    await OTPService.storeOTP(sanitizedPhone, otp, 'login', user._id);

    // Send OTP via WhatsApp
    await AuthServiceAPI.sendOTPViaWhatsApp(sanitizedPhone, otp, 'login', {
      userName: user.name
    });

    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully',
      phone: sanitizedPhone
    });

  } catch (error) {
    console.error('Send delete account OTP error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to send OTP' },
      { status: 500 }
    );
  }
}
