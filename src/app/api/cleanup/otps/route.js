import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/mongodb.js';
import { Otp } from '../../../../models/index.js';

export async function DELETE(request) {
  try {
    await connectDB();
    
    // Delete all existing OTP documents to clear old schema
    const result = await Otp.deleteMany({});
    
    return NextResponse.json({
      success: true,
      message: `Cleaned up ${result.deletedCount} OTP documents`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error('OTP cleanup error:', error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
} 