import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb.js';
import { Wallet, Transaction } from '@/models/index.js';
import { APIAuthMiddleware } from '@/lib/auth-middleware.js';
import { getConfigByCategory } from '@/lib/configService.js';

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
 * POST /api/user/wallet/earn-from-ad
 * Reward user with coins after watching a rewarded video ad
 * 
 * Headers: { Authorization: Bearer <token> }
 * Body: { 
 *   coins: number (required),
 *   type: string (optional, default: 'video_watch'),
 *   metadata: object (optional)
 * }
 * Returns: { success, message, data }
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
    const { coins, type = 'video_watch', metadata = {}, clientTime } = body;

    // 🔒 FRAUD PREVENTION: Validate input
    if (!coins || typeof coins !== 'number' || coins <= 0) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Invalid coins amount. Must be a positive number.',
        },
        { status: 400 }
      );
    }

    // 🔒 FRAUD PREVENTION: Validate type
    if (type !== 'video_watch') {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Invalid transaction type. Must be "video_watch".',
        },
        { status: 400 }
      );
    }

    // 🔒 FRAUD PREVENTION: Validate timestamp (prevent replay attacks)
    if (clientTime) {
      const serverTime = Date.now();
      const timeDiff = Math.abs(serverTime - clientTime);
      const maxTimeDiff = 5 * 60 * 1000; // 5 minutes tolerance
      
      if (timeDiff > maxTimeDiff) {
        console.warn('⚠️ [earn-from-ad] Timestamp mismatch:', {
          userId: user._id,
          clientTime,
          serverTime,
          timeDiff
        });
        return NextResponse.json(
          { 
            success: false, 
            message: 'Request timestamp invalid. Please try again.',
            error: 'TIMESTAMP_INVALID'
          },
          { status: 400 }
        );
      }
    }

    // Get ads config for rewarded ad settings (coins and cooldown)
    const adsConfig = await getConfigByCategory('ads');
    const configuredCoins = adsConfig?.ads?.rewarded_ad_coins || 10;
    
    // ALWAYS use configured coins as source of truth (ignore frontend coins value for security)
    // Frontend coins value is only used for logging/validation
    const coinsToReward = Math.floor(configuredCoins);
    
    console.log('[earn-from-ad] Coins configuration:', {
      frontendRequestedCoins: coins,
      configuredCoins,
      coinsToReward: coinsToReward
    });

    console.log('🎬 [earn-from-ad] Reward request:', {
      userId: user._id,
      coins: coinsToReward,
      configuredCoins,
      type,
      clientTime,
      metadata
    });

    // Get or create user's wallet
    let wallet = await Wallet.findOne({ userId: user._id });
    
    if (!wallet) {
      // Create wallet if it doesn't exist
      wallet = new Wallet({
        userId: user._id,
        coins: 0,
        quizGenerationCredits: 5, // Free credits for new users
        totalEarned: { coins: 0 },
        totalSpent: { coins: 0 },
        isActive: true
      });
      await wallet.save();
    }

    // 🔒 FRAUD PREVENTION: Check for duplicate transactions (prevent replay attacks)
    // Check if a similar transaction was created in the last 30 seconds
    const recentTransaction = await Transaction.findOne({
      userId: user._id,
      type: 'video_watch',
      direction: 'credit',
      createdAt: {
        $gte: new Date(Date.now() - 30 * 1000) // Last 30 seconds
      }
    }).sort({ createdAt: -1 });

    if (recentTransaction) {
      console.warn('⚠️ [earn-from-ad] Duplicate transaction detected:', {
        userId: user._id,
        recentTransactionId: recentTransaction._id,
        recentTransactionTime: recentTransaction.createdAt
      });
      return NextResponse.json(
        { 
          success: false, 
          message: 'Duplicate request detected. Please wait a moment.',
          error: 'DUPLICATE_REQUEST'
        },
        { status: 429 }
      );
    }

    // 🔒 FRAUD PREVENTION: Cooldown check (configurable from admin panel)
    // Use ads config already fetched above
    const cooldownMinutes = adsConfig?.ads?.rewarded_ad_cooldown_minutes || 30;
    const COOLDOWN_MS = cooldownMinutes * 60 * 1000;
    
    const lastRewardTransaction = await Transaction.findOne({
      userId: user._id,
      type: 'video_watch',
      direction: 'credit',
      status: 'completed'
    }).sort({ createdAt: -1 });

    if (lastRewardTransaction) {
      const timeSinceLastReward = Date.now() - new Date(lastRewardTransaction.createdAt).getTime();
      
      if (timeSinceLastReward < COOLDOWN_MS) {
        const minutesRemaining = Math.ceil((COOLDOWN_MS - timeSinceLastReward) / (60 * 1000));
        console.warn('⚠️ [earn-from-ad] Cooldown active:', {
          userId: user._id,
          timeSinceLastReward,
          minutesRemaining
        });
        return NextResponse.json(
          { 
            success: false, 
            message: `Please wait ${minutesRemaining} minute${minutesRemaining > 1 ? 's' : ''} before watching another ad.`,
            error: 'COOLDOWN_ACTIVE',
            cooldownRemaining: COOLDOWN_MS - timeSinceLastReward
          },
          { status: 429 }
        );
      }
    }

    // Store old balance for logging
    const oldCoins = wallet.coins;
    const oldTotalEarned = wallet.totalEarned?.coins || 0;

    // Add coins to wallet
    wallet.coins += coinsToReward;
    
    // Update total earned
    if (!wallet.totalEarned) {
      wallet.totalEarned = { coins: 0 };
    }
    wallet.totalEarned.coins = (wallet.totalEarned.coins || 0) + coinsToReward;

    await wallet.save();

    console.log('💰 [earn-from-ad] Wallet updated:', {
      userId: user._id,
      oldCoins,
      newCoins: wallet.coins,
      coinsAdded: coinsToReward,
      oldTotalEarned,
      newTotalEarned: wallet.totalEarned.coins
    });

    // Create transaction record
    const transaction = new Transaction({
      userId: user._id,
      type: 'video_watch',
      direction: 'credit', // Adding coins
      amount: {
        coins: coinsToReward,
        quizCredits: 0
      },
      description: `Reward for watching rewarded video ad`,
      metadata: {
        ...metadata,
        source: 'rewarded_ad',
        adType: metadata.adType || 'rewarded_video',
        rewardAmount: coinsToReward
      },
      balanceAfter: {
        coins: wallet.coins,
        quizCredits: wallet.quizGenerationCredits || 0
      },
      status: 'completed'
    });

    await transaction.save();

    console.log('✅ [earn-from-ad] Transaction created:', {
      transactionId: transaction._id,
      userId: user._id,
      coins: coinsToReward,
      newBalance: wallet.coins
    });

    return NextResponse.json({
      success: true,
      message: `You earned ${coinsToReward} coins!`,
      data: {
        transaction: {
          id: transaction._id.toString(),
          type: transaction.type,
          direction: transaction.direction,
          amount: transaction.amount,
          description: transaction.description,
          status: transaction.status,
          createdAt: transaction.createdAt
        },
        wallet: {
          coins: wallet.coins,
          quizCredits: wallet.quizGenerationCredits || 0,
          totalEarned: wallet.totalEarned
        }
      }
    });

  } catch (error) {
    console.error('❌ [earn-from-ad] Error:', error);
    console.error('❌ [earn-from-ad] Error stack:', error.stack);
    
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to process reward. Please try again later.',
        error: error.message
      },
      { status: 500 }
    );
  }
}

