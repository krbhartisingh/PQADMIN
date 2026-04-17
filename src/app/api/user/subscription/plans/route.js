import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb.js';
import { SubscriptionPlan } from '@/models/index.js';

/**
 * GET /api/user/subscription/plans
 * Get all active subscription plans
 * 
 * Returns: { success, data: [plans] }
 */
export async function GET(request) {
  try {
    await connectDB();

    const plans = await SubscriptionPlan.find({ isActive: true })
      .sort({ order: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      data: plans.map(plan => ({
        id: plan._id,
        planId: plan.planId,
        name: plan.name,
        displayName: plan.displayName,
        description: plan.description,
        price: plan.price,
        duration: plan.duration,
        features: plan.features,
        benefits: plan.benefits,
        stripedOut: plan.stripedOut,
        popular: plan.popular,
        recommended: plan.recommended,
        color: plan.color,
        icon: plan.icon
      }))
    });

  } catch (error) {
    console.error('❌ [subscription-plans] Error:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch subscription plans'
      },
      { status: 500 }
    );
  }
}

