import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb.js';
import { SubscriptionPlan, Wallet, Transaction } from '@/models/index.js';
import { APIAuthMiddleware } from '@/lib/auth-middleware.js';
import crypto from 'crypto';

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

// Verify Razorpay signature
function verifyRazorpaySignature(orderId, paymentId, signature) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  
  if (!keySecret) {
    throw new Error('Razorpay key secret not configured');
  }

  const generatedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return generatedSignature === signature;
}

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
 * POST /api/user/subscription/verify-payment
 * Verify Razorpay payment and activate subscription
 * 
 * Headers: { Authorization: Bearer <token> }
 * Body: { 
 *   orderId: string, 
 *   paymentId: string, 
 *   signature: string,
 *   planId: string 
 * }
 * Returns: { success, data: { subscription, wallet } }
 */
export async function POST(request) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    await connectDB();
    
    const body = await request.json();
    const { orderId, paymentId, signature, planId } = body;

    // Validate input
    if (!orderId || !paymentId || !signature || !planId) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Missing required payment details' 
        },
        { status: 400 }
      );
    }

    console.log('🔐 [verify-payment] Verifying payment:', {
      userId: user._id,
      orderId,
      paymentId,
      planId
    });

    // Verify Razorpay signature
    const isValid = verifyRazorpaySignature(orderId, paymentId, signature);
    
    if (!isValid) {
      console.error('❌ [verify-payment] Invalid signature');
      return NextResponse.json(
        { success: false, message: 'Invalid payment signature' },
        { status: 400 }
      );
    }

    // Get the subscription plan
    const plan = await SubscriptionPlan.findOne({ 
      planId, 
      isActive: true 
    });

    if (!plan) {
      return NextResponse.json(
        { success: false, message: 'Invalid subscription plan' },
        { status: 404 }
      );
    }

    // Get or create wallet
    let wallet = await Wallet.findOne({ userId: user._id });
    
    if (!wallet) {
      wallet = new Wallet({ userId: user._id });
    }

    // Calculate dates
    const startDate = new Date();
    const endDate = calculateEndDate(startDate, plan.duration);

    // Update subscription
    wallet.subscription = {
      type: plan.planId,
      startDate,
      endDate,
      isActive: true,
      autoRenew: false
    };

    // Add quiz credits if included in plan
    if (plan.features.quizGenerationCredits > 0) {
      wallet.quizGenerationCredits += plan.features.quizGenerationCredits;
    }

    await wallet.save();

    // Create transaction record
    const transaction = new Transaction({
      userId: user._id,
      type: 'subscription_purchase',
      direction: 'debit',
      amount: {
        coins: 0, // Subscription purchase doesn't use coins
        quizCredits: plan.features.quizGenerationCredits || 0
      },
      description: `Purchased ${plan.displayName} subscription`,
      payment: {
        gateway: 'razorpay',
        transactionId: paymentId,
        orderId: orderId,
        status: 'completed'
      },
      metadata: {
        planId: plan.planId,
        planName: plan.name,
        duration: plan.duration,
        priceINR: plan.price.inr,
        features: plan.features,
        subscriptionPeriod: {
          start: startDate,
          end: endDate
        }
      },
      balanceAfter: {
        coins: wallet.coins,
        quizCredits: wallet.quizGenerationCredits
      },
      status: 'completed'
    });

    await transaction.save();

    console.log('✅ [verify-payment] Subscription activated:', {
      userId: user._id,
      planId: plan.planId,
      startDate,
      endDate,
      transactionId: transaction._id
    });

    return NextResponse.json({
      success: true,
      message: `${plan.displayName} subscription activated successfully!`,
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
        }
      }
    });

  } catch (error) {
    console.error('❌ [verify-payment] Error:', error);
    console.error('❌ [verify-payment] Error stack:', error.stack);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to verify payment',
        details: error.message
      },
      { status: 500 }
    );
  }
}

