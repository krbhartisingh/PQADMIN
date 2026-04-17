import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb.js';
import { SubscriptionPlan, Wallet } from '@/models/index.js';
import { APIAuthMiddleware } from '@/lib/auth-middleware.js';
import Razorpay from 'razorpay';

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

// Initialize Razorpay instance
const getRazorpayInstance = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error('Razorpay credentials not configured');
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret
  });
};

/**
 * POST /api/user/subscription/create-order
 * Create a Razorpay order for subscription purchase
 * 
 * Headers: { Authorization: Bearer <token> }
 * Body: { planId: string }
 * Returns: { success, data: { orderId, amount, currency, planDetails } }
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
    const { planId } = body;

    if (!planId) {
      return NextResponse.json(
        { success: false, message: 'Plan ID is required' },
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
        { success: false, message: 'Invalid or inactive subscription plan' },
        { status: 404 }
      );
    }

    // Free plan doesn't require payment
    if (plan.planId === 'free') {
      return NextResponse.json(
        { success: false, message: 'Free plan does not require payment' },
        { status: 400 }
      );
    }

    // Get user's wallet to check current subscription
    const wallet = await Wallet.findOne({ userId: user._id });
    
    if (wallet?.subscription?.isActive && wallet.subscription.type === planId) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'You already have an active subscription for this plan' 
        },
        { status: 400 }
      );
    }

    // Calculate amount (in paise for Razorpay)
    const amountInPaise = Math.round(plan.price.inr * 100);

    console.log('💳 [create-order] Creating Razorpay order:', {
      userId: user._id,
      planId: plan.planId,
      amount: amountInPaise,
      amountINR: plan.price.inr
    });

    // Create Razorpay order
    const razorpay = getRazorpayInstance();
    
    // Generate a short receipt ID (max 40 chars for Razorpay)
    const timestamp = Date.now().toString().slice(-8); // Last 8 digits
    const receiptId = `sub_${timestamp}_${plan.planId}`.substring(0, 40);
    
    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: receiptId,
      notes: {
        userId: user._id.toString(),
        planId: plan.planId,
        planName: plan.name,
        type: 'subscription'
      }
    });

    console.log('✅ [create-order] Razorpay order created:', {
      orderId: razorpayOrder.id,
      amount: razorpayOrder.amount
    });

    return NextResponse.json({
      success: true,
      data: {
        orderId: razorpayOrder.id,
        amount: razorpayOrder.amount,
        amountINR: plan.price.inr,
        currency: razorpayOrder.currency,
        planDetails: {
          id: plan._id,
          planId: plan.planId,
          name: plan.name,
          displayName: plan.displayName,
          duration: plan.duration,
          features: plan.features
        },
        razorpayKeyId: process.env.RAZORPAY_KEY_ID
      }
    });

  } catch (error) {
    console.error('❌ [create-order] Error:', error);
    console.error('❌ [create-order] Error stack:', error.stack);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to create subscription order',
        details: error.message
      },
      { status: 500 }
    );
  }
}

