import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { User } from '../../../../../models/index.js';

export async function GET(request, { params }) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Admin ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    const admin = await User.findById(id)
      .select('-password')
      .lean();

    if (!admin || admin.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Admin not found' },
        { status: 404 }
      );
    }

    // Add formatted permissions for display
    const adminDetails = {
      ...admin,
      permissionsCount: admin.permissions?.length || 0,
      lastActiveFormatted: admin.stats?.lastActive 
        ? new Date(admin.stats.lastActive).toLocaleString() 
        : 'Never'
    };

    return NextResponse.json({
      success: true,
      data: adminDetails
    });

  } catch (error) {
    console.error('Get admin details error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch admin details' },
      { status: 500 }
    );
  }
} 