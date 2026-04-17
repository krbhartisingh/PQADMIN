import { NextResponse } from 'next/server';
import { CleanupService } from '../../../../lib/cleanup.js';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { 
      skipUsers = false, 
      skipOtps = false, 
      batchSize = 1000, 
      maxBatches = 50 
    } = body;
    
    const result = await CleanupService.runCleanup({
      skipUsers,
      skipOtps,
      batchSize,
      maxBatches
    });
    
    return NextResponse.json({
      success: true,
      message: 'Cleanup completed successfully',
      data: result
    });
  } catch (error) {
    console.error('Manual cleanup error:', error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    
    if (action === 'stats') {
      // Return cleanup statistics
      const stats = await CleanupService.getCleanupStats();
      return NextResponse.json({
        success: true,
        message: 'Cleanup statistics retrieved',
        data: stats
      });
    }
    
    // Default: run cleanup
    const result = await CleanupService.runCleanup();
    
    return NextResponse.json({
      success: true,
      message: 'Cleanup completed successfully',
      data: result
    });
  } catch (error) {
    console.error('Manual cleanup error:', error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
