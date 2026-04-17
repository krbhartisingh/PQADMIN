import { NextResponse } from 'next/server';
import { AuthServiceAPI } from '../../../../services/authService.js';

export async function POST(request) {
  try {
    const userData = await request.json();
    const result = await AuthServiceAPI.register(userData);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 400 }
    );
  }
} 