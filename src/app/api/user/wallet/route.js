import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/mongodb.js';
import { Wallet, Transaction, User } from '../../../../models/index.js';
import { APIAuthMiddleware } from '../../../../lib/auth-middleware.js';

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

    // Get user's wallet
    let wallet = await Wallet.findOne({ userId: user._id }).lean();

    // Create wallet if it doesn't exist
    if (!wallet) {
      const newWallet = new Wallet({
        userId: user._id,
        coins: 0,
        quizGenerationCredits: 5, // Free credits for new users
        totalEarned: { coins: 0 },
        totalSpent: { coins: 0 },
        isActive: true
      });

      await newWallet.save();
      wallet = newWallet.toObject();
    }

    // Get recent transactions (last 10)
    const recentTransactions = await Transaction.find({ userId: user._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('type direction amount description status createdAt')
      .lean();

    // Get last rewarded ad transaction for cooldown tracking
    const lastRewardTransaction = await Transaction.findOne({
      userId: user._id,
      type: 'video_watch',
      direction: 'credit',
      status: 'completed'
    })
      .sort({ createdAt: -1 })
      .select('createdAt')
      .lean();
    
    const lastRewardAt = lastRewardTransaction 
      ? new Date(lastRewardTransaction.createdAt).getTime() 
      : 0;

    // Get transaction statistics for the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [transactionStats] = await Transaction.aggregate([
      { 
        $match: { 
          userId: user._id,
          createdAt: { $gte: thirtyDaysAgo },
          status: 'completed'
        }
      },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalEarned: {
            $sum: {
              $cond: [
                { $eq: ['$direction', 'credit'] },
                { $add: ['$amount.coins', '$amount.credits'] },
                0
              ]
            }
          },
          totalSpent: {
            $sum: {
              $cond: [
                { $eq: ['$direction', 'debit'] },
                { $add: ['$amount.coins', '$amount.credits'] },
                0
              ]
            }
          },
          earnedTransactions: {
            $sum: { $cond: [{ $eq: ['$direction', 'credit'] }, 1, 0] }
          },
          spentTransactions: {
            $sum: { $cond: [{ $eq: ['$direction', 'debit'] }, 1, 0] }
          }
        }
      }
    ]);

    const stats = transactionStats || {
      totalTransactions: 0,
      totalEarned: 0,
      totalSpent: 0,
      earnedTransactions: 0,
      spentTransactions: 0
    };

    // Calculate wallet health score (0-100)
    const totalBalance = wallet.coins + (wallet.quizGenerationCredits || 0);
    const totalLifetimeEarned = (wallet.totalEarned?.coins || 0);
    const totalLifetimeSpent = (wallet.totalSpent?.coins || 0);
    
    let healthScore = 50; // Base score
    
    // Bonus for having balance
    if (wallet.coins > 0) healthScore += 20;
    if (wallet.coins > 100) healthScore += 10;
    if (wallet.coins > 500) healthScore += 10;
    
    // Bonus for earning activity
    if (totalLifetimeEarned > totalLifetimeSpent) healthScore += 10;
    
    // Bonus for quiz generation credits
    if (wallet.quizGenerationCredits > 0) healthScore += 10;
    
    // Cap at 100
    healthScore = Math.min(100, healthScore);

    // Prepare wallet data
    const walletData = {
      id: wallet._id,
      coins: wallet.coins,
      quizGenerationCredits: wallet.quizGenerationCredits || 0,
      balances: {
        coins: wallet.coins,
        quizGenerationCredits: wallet.quizGenerationCredits || 0,
        total: wallet.coins + (wallet.quizGenerationCredits || 0)
      },
      lifetime: {
        totalEarned: wallet.totalEarned,
        totalSpent: wallet.totalSpent,
        netBalance: totalLifetimeEarned - totalLifetimeSpent
      },
      subscription: wallet.subscription || {
        type: 'free',
        isActive: false
      },
      stats: {
        ...stats,
        healthScore,
        lastTransactionDate: recentTransactions[0]?.createdAt || null
      },
      recentTransactions: recentTransactions.map(tx => ({
        id: tx._id,
        type: tx.type,
        direction: tx.direction,
        amount: tx.amount,
        description: tx.description,
        status: tx.status,
        createdAt: tx.createdAt
      })),
      isActive: wallet.isActive,
      lastRewardAt, // Timestamp of last rewarded ad (for cooldown tracking)
      createdAt: wallet.createdAt,
      updatedAt: wallet.updatedAt
    };

    return NextResponse.json({
      success: true,
      data: { wallet: walletData },
      message: 'Wallet information retrieved successfully'
    });

  } catch (error) {
    console.error('Get wallet error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch wallet information' },
      { status: 500 }
    );
  }
} 