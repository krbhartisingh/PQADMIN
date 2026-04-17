import { NextResponse } from 'next/server';
import { getPublicConfigs } from '../../../../lib/configService';
import { connectDB } from '../../../../lib/mongodb';

/**
 * GET /api/config/public
 * Get public configurations for mobile app
 */
export async function GET() {
  try {
    await connectDB();
    const publicConfigs = await getPublicConfigs();
    
    return NextResponse.json({
      success: true,
      data: publicConfigs
    });
  } catch (error) {
    console.error('Failed to fetch public configs:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch public configurations' },
      { status: 500 }
    );
  }
}
