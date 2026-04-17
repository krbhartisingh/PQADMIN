import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb.js';
import QuizUsage from '@/models/QuizUsage.js';
import AppConfig from '@/models/AppConfig.js';
import Wallet from '@/models/Wallet.js';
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
 * POST /api/user/quiz/check-limit
 * Check if user can generate more quizzes based on wallet credits
 * 
 * Headers: { Authorization: Bearer <token> }
 * Returns: { canGenerate, availableCredits, dailyUsage, resetsAt }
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

    console.log('🔍 [check-limit] Request received for userId:', user._id);

    // Get or create user's wallet
    let wallet = await Wallet.findOne({ userId: user._id });
    
    if (!wallet) {
      console.log('💳 [check-limit] Creating new wallet for user');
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

    console.log('💰 [check-limit] User wallet:', {
      quizGenerationCredits: wallet.quizGenerationCredits,
      coins: wallet.coins
    });

    // Get today's usage for analytics
    const todayUsage = await QuizUsage.getOrCreateToday(user._id.toString());
    
    console.log('📊 [check-limit] Today usage:', {
      date: todayUsage.date,
      quizCount: todayUsage.quizCount
    });

    // Check if user has credits available
    const canGenerate = wallet.quizGenerationCredits > 0;
    
    const limitCheck = {
      canGenerate: canGenerate,
      availableCredits: wallet.quizGenerationCredits,
      creditsRequired: 1, // Cost per quiz generation
      dailyUsage: {
        today: todayUsage.quizCount,
        date: todayUsage.date
      },
      walletBalance: {
        coins: wallet.coins
      },
      resetsAt: QuizUsage.getNextResetTime(),
      message: canGenerate 
        ? `You have ${wallet.quizGenerationCredits} quiz credits available`
        : 'No quiz credits available. Please purchase more credits.'
    };
    
    console.log('✅ [check-limit] Limit check result:', JSON.stringify(limitCheck, null, 2));

    return NextResponse.json({
      success: true,
      data: limitCheck
    });

  } catch (error) {
    console.error('❌ [check-limit] Error:', error);
    console.error('❌ [check-limit] Error stack:', error.stack);
    
    // Fail gracefully - allow quiz generation if check fails
    return NextResponse.json({
      success: true,
      data: {
        canGenerate: true,
        availableCredits: 1,
        creditsRequired: 1,
        dailyUsage: { today: 0, date: new Date().toISOString().split('T')[0] },
        resetsAt: new Date().toISOString(),
        message: 'Quiz generation allowed (fallback mode)'
      }
    });
  }
}

