import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { connectDB } from '@/lib/mongodb.js';
import { SubscriptionPlan, Wallet, Transaction, User } from '@/models/index.js';

// Calculate subscription end date
function calculateEndDate(startDate, duration) {
  const endDate = new Date(startDate);
  
  switch (duration.unit) {
    case 'day':
      endDate.setDate(endDate.getDate() + duration.value);
      break;
    case 'week':
      endDate.setDate(endDate.getDate() + (duration.value * 7));
      break;
    case 'month':
      endDate.setMonth(endDate.getMonth() + duration.value);
      break;
    case 'year':
      endDate.setFullYear(endDate.getFullYear() + duration.value);
      break;
    case 'lifetime':
      endDate.setFullYear(endDate.getFullYear() + 100); // 100 years for lifetime
      break;
    default:
      endDate.setMonth(endDate.getMonth() + 1);
  }
  
  return endDate;
}

/**
 * POST /api/admin/subscription/users/[userId]/activate
 * Manually activate a subscription for a user (Admin only)
 * 
 * Body: { 
 *   planId: string (required),
 *   startDate?: string (ISO date, optional - defaults to now),
 *   endDate?: string (ISO date, optional - calculated from plan duration if not provided),
 *   reason?: string (optional - reason for manual activation),
 *   payment?: {
 *     gateway?: string (optional - 'razorpay', 'cashfree', 'admin_manual', etc.),
 *     transactionId?: string (optional - payment/transaction ID),
 *     orderId?: string (optional - order ID),
 *     paymentId?: string (optional - payment ID, same as transactionId),
 *     signature?: string (optional - payment signature),
 *     amount?: number (optional - payment amount),
 *     currency?: string (optional - payment currency, default: 'INR')
 *   }
 * }
 * Returns: { success, message, data: { subscription, wallet, transaction } }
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

    const body = await request.json();
    const { 
      planId, 
      startDate: customStartDate, 
      endDate: customEndDate, 
      reason,
      payment 
    } = body;

    if (!planId) {
      return NextResponse.json(
        { success: false, message: 'Plan ID is required' },
        { status: 400 }
      );
    }

    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    // Get the subscription plan
    const plan = await SubscriptionPlan.findOne({ 
      planId, 
      isActive: true 
    });

    if (!plan) {
      return NextResponse.json(
        { success: false, message: 'Invalid or inactive subscription plan' },
        { status: 404 }
      );
    }

    // Get or create wallet
    let wallet = await Wallet.findOne({ userId });
    
    if (!wallet) {
      wallet = new Wallet({ userId });
    }

    // Calculate dates
    const startDate = customStartDate ? new Date(customStartDate) : new Date();
    const endDate = customEndDate 
      ? new Date(customEndDate) 
      : calculateEndDate(startDate, plan.duration);

    // Validate dates
    if (isNaN(startDate.getTime())) {
      return NextResponse.json(
        { success: false, message: 'Invalid start date format' },
        { status: 400 }
      );
    }

    if (isNaN(endDate.getTime())) {
      return NextResponse.json(
        { success: false, message: 'Invalid end date format' },
        { status: 400 }
      );
    }

    if (endDate <= startDate) {
      return NextResponse.json(
        { success: false, message: 'End date must be after start date' },
        { status: 400 }
      );
    }

    // Extract payment details if provided
    const paymentGateway = payment?.gateway || 'admin_manual';
    const transactionId = payment?.transactionId || payment?.paymentId || `admin_${Date.now()}_${userId}`;
    const orderId = payment?.orderId || null;
    const paymentSignature = payment?.signature || null;
    const paymentAmount = payment?.amount || plan.price.inr;
    const paymentCurrency = payment?.currency || 'INR';

    console.log('👤 [admin-activate] Activating subscription:', {
      userId,
      planId: plan.planId,
      adminId: session.user.id,
      adminName: session.user.name || session.user.phone,
      startDate,
      endDate,
      reason: reason || 'Manual activation by admin',
      paymentGateway,
      transactionId,
      orderId,
      paymentAmount,
      paymentCurrency
    });

    // Store previous subscription info if exists
    const previousSubscription = wallet.subscription ? { ...wallet.subscription } : null;

    // Update subscription
    wallet.subscription = {
      type: plan.planId,
      startDate,
      endDate,
      isActive: true,
      autoRenew: false,
      activatedBy: 'admin',
      activatedAt: new Date(),
      activationReason: reason || `Manually activated by admin: ${session.user.name || session.user.phone}`,
      previousPlan: previousSubscription?.type || 'free'
    };

    // Add quiz credits if included in plan
    if (plan.features.quizGenerationCredits > 0) {
      wallet.quizGenerationCredits += plan.features.quizGenerationCredits;
    }

    await wallet.save();

    // Prepare payment object
    const paymentData = {
      gateway: paymentGateway,
      transactionId: transactionId,
      orderId: orderId,
      status: 'completed'
    };

    // Add additional payment details to metadata if provided
    const paymentMetadata = {};
    if (payment?.paymentId) paymentMetadata.paymentId = payment.paymentId;
    if (paymentSignature) paymentMetadata.signature = paymentSignature;
    if (paymentAmount) paymentMetadata.amount = paymentAmount;
    if (paymentCurrency) paymentMetadata.currency = paymentCurrency;

    // Create transaction record
    const transaction = new Transaction({
      userId,
      type: 'subscription_purchase',
      direction: 'debit',
      amount: {
        coins: 0,
        quizCredits: plan.features.quizGenerationCredits || 0
      },
      description: `Admin activated ${plan.displayName} subscription${reason ? `: ${reason}` : ''}`,
      payment: paymentData,
      metadata: {
        planId: plan.planId,
        planName: plan.name,
        duration: plan.duration,
        priceINR: plan.price.inr,
        features: plan.features,
        subscriptionPeriod: {
          start: startDate,
          end: endDate
        },
        adminActivation: {
          adminId: session.user.id,
          adminName: session.user.name || session.user.phone,
          reason: reason || 'Manual activation by admin',
          previousPlan: previousSubscription?.type || 'free',
          hasPaymentDetails: !!payment
        },
        // Include additional payment details in metadata
        ...(Object.keys(paymentMetadata).length > 0 && { paymentDetails: paymentMetadata })
      },
      balanceAfter: {
        coins: wallet.coins,
        quizCredits: wallet.quizGenerationCredits
      },
      status: 'completed'
    });

    await transaction.save();

    console.log('✅ [admin-activate] Subscription activated:', {
      userId,
      planId: plan.planId,
      startDate,
      endDate,
      transactionId: transaction._id
    });

    return NextResponse.json({
      success: true,
      message: `${plan.displayName} subscription activated successfully for user`,
      data: {
        subscription: {
          type: plan.planId,
          planName: plan.displayName,
          startDate,
          endDate,
          isActive: true,
          features: plan.features
        },
        wallet: {
          coins: wallet.coins,
          quizGenerationCredits: wallet.quizGenerationCredits
        },
        transaction: {
          id: transaction._id,
          timestamp: transaction.createdAt
        },
        user: {
          id: user._id,
          name: user.name,
          phone: user.phone
        }
      }
    });

  } catch (error) {
    console.error('❌ [admin-activate] Error:', error);
    console.error('❌ [admin-activate] Error stack:', error.stack);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to activate subscription',
        details: error.message
      },
      { status: 500 }
    );
  }
}

