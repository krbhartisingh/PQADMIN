import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb.js';
import QuizUsage from '@/models/QuizUsage.js';
import AppConfig from '@/models/AppConfig.js';
import Wallet from '@/models/Wallet.js';
import Transaction from '@/models/Transaction.js';
import { APIAuthMiddleware } from '@/lib/auth-middleware.js';

// Helper function to get user from request with proper JWT validation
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
 * POST /api/user/quiz/track-generation
 * Track quiz generation, deduct credits from wallet, and create transaction
 * 
 * Headers: { Authorization: Bearer <token> }
 * Body: { quizData: { type, subject, topic, questionCount } (optional) }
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
    const { quizData = {} } = body;

    console.log('📊 [track-generation] Request received');
    console.log('📊 [track-generation] userId:', user._id);
    console.log('📊 [track-generation] quizData:', JSON.stringify(quizData, null, 2));

    // Get or create user's wallet
    let wallet = await Wallet.findOne({ userId: user._id });
    
    if (!wallet) {
      console.log('💳 [track-generation] Creating new wallet for user');
      wallet = new Wallet({
        userId: user._id,
        coins: 0,
        quizGenerationCredits: 5,
        totalEarned: { coins: 0 },
        totalSpent: { coins: 0 },
        isActive: true
      });
      await wallet.save();
    }

    console.log('💰 [track-generation] Wallet before deduction:', {
      quizGenerationCredits: wallet.quizGenerationCredits
    });

    // Check if user has enough credits
    if (wallet.quizGenerationCredits < 1) {
      console.warn('⚠️ [track-generation] Insufficient quiz credits!');
      return NextResponse.json(
        { 
          success: false, 
          error: 'Insufficient quiz credits',
          data: {
            availableCredits: wallet.quizGenerationCredits,
            requiredCredits: 1,
            message: 'You do not have enough quiz credits to generate a quiz.'
          }
        },
        { status: 402 } // Payment Required
      );
    }

    // Deduct 1 credit from wallet
    const creditsToDeduct = 1;
    wallet.quizGenerationCredits = Math.max(0, wallet.quizGenerationCredits - creditsToDeduct);
    
    console.log('💰 [track-generation] Wallet after deduction:', {
      quizGenerationCredits: wallet.quizGenerationCredits
    });

    // Save wallet
    await wallet.save();

    // Create transaction record for audit trail
    const transaction = new Transaction({
      userId: user._id,
      type: 'quiz_generation',
      direction: 'debit',
      amount: {
        coins: 0,
        quizCredits: creditsToDeduct
      },
      description: `Quiz generation - ${quizData.type || 'unknown'} (${quizData.questionCount || 'N/A'} questions)`,
      metadata: {
        quizType: quizData.type,
        subject: quizData.subject,
        topic: quizData.topic,
        questionCount: quizData.questionCount
      },
      balanceAfter: {
        coins: wallet.coins,
        quizCredits: wallet.quizGenerationCredits
      },
      status: 'completed'
    });

    await transaction.save();

    console.log('💳 [track-generation] Transaction created:', transaction._id);

    // Track in QuizUsage for analytics
    console.log('🎯 [track-generation] Calling QuizUsage.trackGeneration...');
    let usage;
    try {
      usage = await QuizUsage.trackGeneration(user._id.toString(), quizData);
      console.log('✅ [track-generation] trackGeneration returned:', usage);
    } catch (trackError) {
      console.error('❌ [track-generation] trackGeneration failed:', trackError);
      // Don't fail the entire request if analytics tracking fails
      usage = { quizCount: 0, date: new Date().toISOString().split('T')[0] };
    }
    
    console.log('✅ [track-generation] Generation tracked successfully');
    console.log('📊 [track-generation] Updated usage:', {
      quizCount: usage.quizCount,
      date: usage.date,
      quizzesLength: usage.quizzes?.length || 0
    });

    return NextResponse.json({
      success: true,
      message: 'Quiz generation tracked successfully',
      data: {
        creditsDeducted: creditsToDeduct,
        availableCredits: wallet.quizGenerationCredits,
        dailyUsage: {
          today: usage.quizCount,
          date: usage.date
        },
        transaction: {
          id: transaction._id,
          timestamp: transaction.createdAt
        },
        walletBalance: {
          coins: wallet.coins
        }
      }
    });

  } catch (error) {
    console.error('❌ [track-generation] Error:', error);
    console.error('❌ [track-generation] Error name:', error.name);
    console.error('❌ [track-generation] Error message:', error.message);
    console.error('❌ [track-generation] Error stack:', error.stack);
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to track quiz generation',
        details: error.message
      },
      { status: 500 }
    );
  }
}

