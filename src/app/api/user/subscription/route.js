import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb.js';
import { Wallet, Transaction } from '@/models/index.js';
import SubscriptionPlan from '@/models/SubscriptionPlan.js';
import { APIAuthMiddleware } from '@/lib/auth-middleware.js';

// Helper function to get user from request
async function getUserFromRequest(request) {
  try {
    const user = await APIAuthMiddleware.authenticateUser(request);
    return user;
  } catch (error) {
    console.error('Authentication error:', error.message);
    return null;
  }
}

/**
 * GET /api/user/subscription
 * Get current user subscription details
 * 
 * Headers: { Authorization: Bearer <token> }
 * Returns: { success, data: { subscription, daysRemaining } }
 */
export async function GET(request) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    await connectDB();

    const wallet = await Wallet.findOne({ userId: user._id });

    if (!wallet || !wallet.subscription) {
      return NextResponse.json({
        success: true,
        data: {
          subscription: {
            type: 'free',
            isActive: false
          },
          daysRemaining: null
        }
      });
    }

    // Calculate days remaining
    let daysRemaining = null;
    if (wallet.subscription.isActive && wallet.subscription.endDate) {
      const now = new Date();
      const endDate = new Date(wallet.subscription.endDate);
      const diffTime = endDate - now;
      daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      // Auto-deactivate if expired
      if (daysRemaining <= 0) {
        wallet.subscription.isActive = false;
        await wallet.save();
        daysRemaining = 0;
      }
    }

    // Fetch plan details to get adFreeExperience
    let planDetails = null;
    let adFreeExperience = false;
    
    if (wallet.subscription.isActive && wallet.subscription.type !== 'free') {
      const plan = await SubscriptionPlan.findOne({ 
        planId: wallet.subscription.type,
        isActive: true 
      });
      
      if (plan) {
        planDetails = {
          planId: plan.planId,
          name: plan.name,
          displayName: plan.displayName,
          features: plan.features
        };
        adFreeExperience = plan.features?.adFreeExperience || false;
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        subscription: {
          type: wallet.subscription.type,
          startDate: wallet.subscription.startDate,
          endDate: wallet.subscription.endDate,
          isActive: wallet.subscription.isActive,
          autoRenew: wallet.subscription.autoRenew,
          adFreeExperience: adFreeExperience,
          planDetails: planDetails
        },
        daysRemaining,
        wallet: {
          coins: wallet.coins,
          quizGenerationCredits: wallet.quizGenerationCredits
        }
      }
    });

  } catch (error) {
    console.error('❌ [get-subscription] Error:', error);
    
    return NextResponse.json(
      { success: false, error: 'Failed to fetch subscription' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/user/subscription
 * Cancel current subscription
 * 
 * Headers: { Authorization: Bearer <token> }
 * Returns: { success, message }
 */
export async function DELETE(request) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    await connectDB();

    const wallet = await Wallet.findOne({ userId: user._id });

    if (!wallet || !wallet.subscription || !wallet.subscription.isActive) {
      return NextResponse.json(
        { success: false, message: 'No active subscription to cancel' },
        { status: 400 }
      );
    }

    const previousSubscription = { ...wallet.subscription };

    console.log('🚫 [cancel-subscription] Cancelling subscription:', {
      userId: user._id,
      currentPlan: previousSubscription.type
    });

    // Revert to free plan
    wallet.subscription = {
      type: 'free',
      isActive: true,
      startDate: new Date(),
      endDate: null, // Free plan never expires
      autoRenew: false,
      previousPlan: previousSubscription.type,
      cancelledAt: new Date(),
      cancelledBy: 'user',
      cancellationReason: 'Cancelled by user'
    };

    // Reset to free plan limits
    wallet.quizGenerationCredits = 5; // Free plan credits

    await wallet.save();

    // Create transaction record
    const transaction = new Transaction({
      userId: user._id,
      type: 'subscription_cancelled',
      direction: 'neutral',
      amount: {
        inr: 0
      },
      description: `Cancelled ${previousSubscription.type} subscription`,
      metadata: {
        previousSubscription,
        cancelledAt: new Date(),
        validUntil: previousSubscription.endDate
      },
      balanceAfter: {
        coins: wallet.coins,
        quizCredits: wallet.quizGenerationCredits
      },
      status: 'completed'
    });

    await transaction.save();

    console.log('✅ [cancel-subscription] Subscription cancelled, reverted to free plan:', {
      userId: user._id,
      previousPlan: previousSubscription.type,
      newPlan: 'free'
    });

    return NextResponse.json({
      success: true,
      message: 'Subscription cancelled. You have been reverted to the Free plan.',
      data: {
        subscription: wallet.subscription,
        previousPlan: previousSubscription.type
      }
    });

  } catch (error) {
    console.error('❌ [cancel-subscription] Error:', error);
    
    return NextResponse.json(
      { success: false, error: 'Failed to cancel subscription' },
      { status: 500 }
    );
  }
}

