import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { connectDB } from '@/lib/mongodb.js';
import { Wallet } from '@/models/index.js';

/**
 * POST /api/admin/subscription/users/[userId]/cancel
 * Cancel a user's subscription (Admin only)
 * 
 * Returns: { success, message }
 */
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Unauthorized - Admin access required' },
        { status: 403 }
      );
    }

    await connectDB();
    
    // Next.js 15 requires awaiting params
    const { userId } = await params;

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'User ID is required' },
        { status: 400 }
      );
    }

    // Find user's wallet
    const wallet = await Wallet.findOne({ userId });

    if (!wallet) {
      return NextResponse.json(
        { success: false, message: 'User wallet not found' },
        { status: 404 }
      );
    }

    // Check if user has an active subscription
    if (!wallet.subscription || !wallet.subscription.isActive) {
      return NextResponse.json(
        { success: false, message: 'User does not have an active subscription' },
        { status: 400 }
      );
    }

    console.log('🚫 [admin-cancel] Cancelling subscription:', {
      userId,
      currentPlan: wallet.subscription.type,
      adminId: session.user.id
    });

    // Revert to free plan
    wallet.subscription = {
      type: 'free',
      isActive: true,
      startDate: new Date(),
      endDate: null, // Free plan never expires
      autoRenew: false,
      previousPlan: wallet.subscription.type, // Store previous plan
      cancelledAt: new Date(),
      cancelledBy: 'admin',
      cancellationReason: `Cancelled by admin: ${session.user.name || session.user.phone}`
    };

    // Reset to free plan limits
    wallet.quizGenerationCredits = 5; // Free plan credits
    
    await wallet.save();

    console.log('✅ [admin-cancel] Subscription cancelled, reverted to free plan');

    return NextResponse.json({
      success: true,
      message: 'Subscription cancelled successfully. User reverted to Free plan.'
    });

  } catch (error) {
    console.error('❌ [admin-cancel] Error:', error);
    console.error('❌ [admin-cancel] Error stack:', error.stack);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to cancel subscription',
        details: error.message
      },
      { status: 500 }
    );
  }
}

