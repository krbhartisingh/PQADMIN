import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb.js';
import { Wallet, Transaction } from '@/models/index.js';
import { APIAuthMiddleware } from '@/lib/auth-middleware.js';

// Conversion rate: 10 coins = 1 quiz credit
const CONVERSION_RATE = 10;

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
 * POST /api/user/wallet/convert
 * Convert coins to quiz generation credits
 * 
 * Headers: { Authorization: Bearer <token> }
 * Body: { coins: number } - Amount of coins to convert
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
    const { coins } = body;

    // Validate input
    if (!coins || coins < CONVERSION_RATE) {
      return NextResponse.json(
        { 
          success: false, 
          message: `Minimum ${CONVERSION_RATE} coins required for conversion`,
          data: {
            conversionRate: CONVERSION_RATE,
            minCoins: CONVERSION_RATE
          }
        },
        { status: 400 }
      );
    }

    const coinsToConvert = parseInt(coins);
    if (isNaN(coinsToConvert) || coinsToConvert % CONVERSION_RATE !== 0) {
      return NextResponse.json(
        { 
          success: false, 
          message: `Coins must be a multiple of ${CONVERSION_RATE}`,
          data: {
            conversionRate: CONVERSION_RATE
          }
        },
        { status: 400 }
      );
    }

    console.log('🔄 [convert] Conversion request:', {
      userId: user._id,
      coins: coinsToConvert
    });

    // Get user's wallet
    let wallet = await Wallet.findOne({ userId: user._id });
    
    if (!wallet) {
      return NextResponse.json(
        { success: false, message: 'Wallet not found' },
        { status: 404 }
      );
    }

    // Check if user has enough coins
    if (wallet.coins < coinsToConvert) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Insufficient coins',
          data: {
            availableCoins: wallet.coins,
            requiredCoins: coinsToConvert
          }
        },
        { status: 402 }
      );
    }

    // Calculate quiz credits to add
    const quizCreditsToAdd = Math.floor(coinsToConvert / CONVERSION_RATE);

    console.log('💱 [convert] Conversion calculation:', {
      coinsToDeduct: coinsToConvert,
      quizCreditsToAdd: quizCreditsToAdd,
      rate: CONVERSION_RATE
    });

    // Deduct coins
    wallet.coins -= coinsToConvert;
    wallet.totalSpent.coins = (wallet.totalSpent.coins || 0) + coinsToConvert;

    // Add quiz credits
    wallet.quizGenerationCredits += quizCreditsToAdd;

    await wallet.save();

    // Create transaction record
    const transaction = new Transaction({
      userId: user._id,
      type: 'coin_to_quiz_credit',
      direction: 'debit', // Deducting coins
      amount: {
        coins: coinsToConvert,
        quizCredits: quizCreditsToAdd
      },
      description: `Converted ${coinsToConvert} coins to ${quizCreditsToAdd} quiz credits`,
      metadata: {
        conversionRate: CONVERSION_RATE,
        coinsSpent: coinsToConvert,
        quizCreditsReceived: quizCreditsToAdd
      },
      balanceAfter: {
        coins: wallet.coins,
        quizCredits: wallet.quizGenerationCredits
      },
      status: 'completed'
    });

    await transaction.save();

    console.log('✅ [convert] Conversion successful:', {
      transactionId: transaction._id,
      newCoinBalance: wallet.coins,
      newQuizCreditBalance: wallet.quizGenerationCredits
    });

    return NextResponse.json({
      success: true,
      message: `Successfully converted ${coinsToConvert} coins to ${quizCreditsToAdd} quiz credits`,
      data: {
        coinsSpent: coinsToConvert,
        quizCreditsReceived: quizCreditsToAdd,
        conversionRate: CONVERSION_RATE,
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
    console.error('❌ [convert] Error:', error);
    console.error('❌ [convert] Error stack:', error.stack);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to convert coins',
        details: error.message
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/user/wallet/convert
 * Get conversion rate information
 * 
 * Headers: { Authorization: Bearer <token> }
 * Returns: { success, data: { rate, examples } }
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

    // Get user's current wallet
    const wallet = await Wallet.findOne({ userId: user._id });

    const maxConversion = wallet ? Math.floor(wallet.coins / CONVERSION_RATE) : 0;

    return NextResponse.json({
      success: true,
      data: {
        conversionRate: CONVERSION_RATE,
        description: `${CONVERSION_RATE} coins = 1 quiz credit`,
        currentBalance: {
          coins: wallet?.coins || 0,
          quizCredits: wallet?.quizGenerationCredits || 0
        },
        maxConversion: {
          coins: maxConversion * CONVERSION_RATE,
          quizCredits: maxConversion
        },
        examples: [
          { coins: 100, quizCredits: 1 },
          { coins: 500, quizCredits: 5 },
          { coins: 1000, quizCredits: 10 },
          { coins: 5000, quizCredits: 50 }
        ]
      }
    });

  } catch (error) {
    console.error('❌ [convert-info] Error:', error);
    
    return NextResponse.json(
      { success: false, error: 'Failed to get conversion info' },
      { status: 500 }
    );
  }
}

