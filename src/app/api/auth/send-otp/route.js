import { NextResponse } from 'next/server';
import { AuthServiceAPI } from '../../../../services/authService.js';

export async function POST(request) {
  try {
    const { phone, type, userData } = await request.json();

    if (!phone) {
      return NextResponse.json(
        { success: false, message: 'Phone number is required' },
        { status: 400 }
      );
    }

    // For registration, userData is required
    if (type === 'register' && (!userData || !userData.name)) {
      return NextResponse.json(
        { success: false, message: 'Name is required for registration' },
        { status: 400 }
      );
    }

    const result = await AuthServiceAPI.sendOTP(phone, type, userData);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 400 }
    );
  }
} 