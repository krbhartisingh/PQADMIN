import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { Transaction } from '../../../../../models/index.js';
import { APIAuthMiddleware } from '../../../../../lib/auth-middleware.js';
import { getConfigByCategory } from '../../../../../lib/configService.js';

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
 * GET /api/user/wallet/check-cooldown
 * Check if user can watch ad based on cooldown period
 * 
 * Headers: { Authorization: Bearer <token> }
 * Returns: { 
 *   success, 
 *   data: { 
 *     canWatch: boolean,
 *     lastRewardAt: number,
 *     cooldownMs: number,
 *     timeSinceLastReward: number,
 *     timeRemaining: number,
 *     minutesRemaining: number
 *   }
 * }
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

    // Get ads config for cooldown period
    const adsConfig = await getConfigByCategory('ads');
    const cooldownMinutes = adsConfig?.ads?.rewarded_ad_cooldown_minutes || 30;
    const COOLDOWN_MS = cooldownMinutes * 60 * 1000;

    // Get last rewarded ad transaction
    const lastRewardTransaction = await Transaction.findOne({
      userId: user._id,
      type: 'video_watch',
      direction: 'credit',
      status: 'completed'
    }).sort({ createdAt: -1 }).lean();

    const now = Date.now();
    const lastRewardAt = lastRewardTransaction 
      ? new Date(lastRewardTransaction.createdAt).getTime() 
      : 0;
    
    const timeSinceLastReward = lastRewardAt > 0 ? now - lastRewardAt : 0;
    const canWatch = lastRewardAt === 0 || timeSinceLastReward >= COOLDOWN_MS;
    const timeRemaining = canWatch ? 0 : COOLDOWN_MS - timeSinceLastReward;
    const minutesRemaining = canWatch ? 0 : Math.ceil(timeRemaining / (60 * 1000));

    return NextResponse.json({
      success: true,
      data: {
        canWatch,
        lastRewardAt,
        cooldownMs: COOLDOWN_MS,
        timeSinceLastReward,
        timeRemaining,
        minutesRemaining,
        cooldownMinutes
      }
    });

  } catch (error) {
    console.error('Check cooldown error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to check cooldown status' },
      { status: 500 }
    );
  }
}

