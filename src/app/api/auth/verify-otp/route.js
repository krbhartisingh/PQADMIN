import { NextResponse } from 'next/server';
import { AuthServiceAPI } from '../../../../services/authService.js';

export async function POST(request) {
  try {
    const { phone, otp } = await request.json();

    if (!phone || !otp) {
      return NextResponse.json(
        { success: false, message: 'Phone number and OTP are required' },
        { status: 400 }
      );
    }

    // Verify OTP and activate user account
    const result = await AuthServiceAPI.verifyOTPAndActivate(phone, otp);

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 400 }
    );
  }
} 