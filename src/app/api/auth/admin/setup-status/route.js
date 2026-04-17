import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { User } from '../../../../../models/index.js';

export async function GET() {
  try {
    await connectDB();
    
    // Check if any active, verified admin users exist
    const adminCount = await User.countDocuments({ 
      role: 'admin',
      accountStatus: 'active',
      phoneVerified: true 
    });
    const setupRequired = adminCount === 0;

    return NextResponse.json({
      success: true,
      setupRequired: setupRequired,
      message: setupRequired 
        ? 'Admin setup is required'
        : 'Admin already exists'
    });

  } catch (error) {
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to check setup status',
        setupRequired: false 
      },
      { status: 500 }
    );
  }
} 