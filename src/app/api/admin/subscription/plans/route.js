import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb.js';
import { SubscriptionPlan, Wallet } from '@/models/index.js';

/**
 * GET /api/admin/subscription/plans
 * Get all subscription plans (including inactive)
 */
export async function GET(request) {
  try {
    await connectDB();

    const plans = await SubscriptionPlan.find({})
      .sort({ order: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      data: plans
    });

  } catch (error) {
    console.error('❌ [admin-plans] Error:', error);
    
    return NextResponse.json(
      { success: false, error: 'Failed to fetch subscription plans' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/subscription/plans
 * Create a new subscription plan
 */
export async function POST(request) {
  try {
    await connectDB();
    
    const body = await request.json();

    // Create new plan
    const plan = new SubscriptionPlan(body);
    await plan.save();

    console.log('✅ [admin-plans] Plan created:', plan._id);

    return NextResponse.json({
      success: true,
      message: 'Subscription plan created successfully',
      data: plan
    });

  } catch (error) {
    console.error('❌ [admin-plans] Error:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to create subscription plan',
        details: error.message
      },
      { status: 500 }
    );
  }
}

