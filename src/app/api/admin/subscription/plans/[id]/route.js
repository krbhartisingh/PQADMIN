import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb.js';
import { SubscriptionPlan } from '@/models/index.js';

/**
 * PUT /api/admin/subscription/plans/[id]
 * Update a subscription plan
 */
export async function PUT(request, { params }) {
  try {
    await connectDB();
    
    const { id } = params;
    const body = await request.json();

    const plan = await SubscriptionPlan.findByIdAndUpdate(
      id,
      body,
      { new: true, runValidators: true }
    );

    if (!plan) {
      return NextResponse.json(
        { success: false, message: 'Plan not found' },
        { status: 404 }
      );
    }

    console.log('✅ [admin-plans] Plan updated:', plan._id);

    return NextResponse.json({
      success: true,
      message: 'Subscription plan updated successfully',
      data: plan
    });

  } catch (error) {
    console.error('❌ [admin-plans] Error:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to update subscription plan',
        details: error.message
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/subscription/plans/[id]
 * Delete a subscription plan
 */
export async function DELETE(request, { params }) {
  try {
    await connectDB();
    
    const { id } = params;

    const plan = await SubscriptionPlan.findByIdAndDelete(id);

    if (!plan) {
      return NextResponse.json(
        { success: false, message: 'Plan not found' },
        { status: 404 }
      );
    }

    console.log('✅ [admin-plans] Plan deleted:', plan._id);

    return NextResponse.json({
      success: true,
      message: 'Subscription plan deleted successfully'
    });

  } catch (error) {
    console.error('❌ [admin-plans] Error:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to delete subscription plan',
        details: error.message
      },
      { status: 500 }
    );
  }
}

