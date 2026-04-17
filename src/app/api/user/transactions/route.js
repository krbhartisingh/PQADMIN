import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/mongodb.js';
import { Transaction, Quiz, User } from '../../../../models/index.js';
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

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 20;
    const type = searchParams.get('type') || 'all';
    const direction = searchParams.get('direction') || 'all';
    const status = searchParams.get('status') || 'all';
    const dateRange = searchParams.get('dateRange') || '30d';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    await connectDB();

    // Build match conditions
    const matchConditions = {
      userId: user._id
    };

    // Add type filter
    if (type !== 'all') {
      matchConditions.type = type;
    }

    // Add direction filter
    if (direction !== 'all') {
      matchConditions.direction = direction;
    }

    // Add status filter
    if (status !== 'all') {
      matchConditions.status = status;
    }

    // Add date range filter
    if (dateRange !== 'all') {
      const now = new Date();
      let startDate;

      switch (dateRange) {
        case '7d':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case '30d':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
        case '90d':
          startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
          break;
        case '1y':
          startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
          break;
        default:
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }

      matchConditions.createdAt = { $gte: startDate };
    }

    // Get total count
    const totalCount = await Transaction.countDocuments(matchConditions);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObject = {};
    sortObject[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Fetch transactions
    const transactions = await Transaction.find(matchConditions)
      .sort(sortObject)
      .skip(skip)
      .limit(limit)
      .lean();

    // Enhance transactions with related data
    const enhancedTransactions = await Promise.all(
      transactions.map(async (transaction) => {
        const enhancedTx = {
          id: transaction._id,
          type: transaction.type,
          direction: transaction.direction,
          amount: transaction.amount,
          description: transaction.description,
          status: transaction.status,
          createdAt: transaction.createdAt,
          metadata: transaction.metadata
        };

        // Add related quiz information if available
        if (transaction.relatedTo?.quizId) {
          try {
            const quiz = await Quiz.findById(transaction.relatedTo.quizId)
              .select('title type difficulty')
              .lean();
            
            if (quiz) {
              enhancedTx.relatedQuiz = {
                id: quiz._id,
                title: quiz.title,
                type: quiz.type,
                difficulty: quiz.difficulty
              };
            }
          } catch (error) {
            // Quiz might be deleted, continue without it
          }
        }

        // Add payment information if available
        if (transaction.payment) {
          enhancedTx.payment = {
            gateway: transaction.payment.gateway,
            transactionId: transaction.payment.transactionId,
            status: transaction.payment.status
          };
        }

        return enhancedTx;
      })
    );

    // Get summary statistics
    const [summaryResult] = await Transaction.aggregate([
      { $match: { userId: user._id, status: 'completed' } },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalEarned: {
            $sum: {
              $cond: [
                { $eq: ['$direction', 'credit'] },
                { $add: ['$amount.coins', '$amount.credits', '$amount.quizCredits'] },
                0
              ]
            }
          },
          totalSpent: {
            $sum: {
              $cond: [
                { $eq: ['$direction', 'debit'] },
                { $add: ['$amount.coins', '$amount.credits', '$amount.quizCredits'] },
                0
              ]
            }
          },
          earnedCoins: {
            $sum: { $cond: [{ $eq: ['$direction', 'credit'] }, '$amount.coins', 0] }
          },
          spentCoins: {
            $sum: { $cond: [{ $eq: ['$direction', 'debit'] }, '$amount.coins', 0] }
          },
          earnedCredits: {
            $sum: { $cond: [{ $eq: ['$direction', 'credit'] }, '$amount.credits', 0] }
          },
          spentCredits: {
            $sum: { $cond: [{ $eq: ['$direction', 'debit'] }, '$amount.credits', 0] }
          }
        }
      }
    ]);

    // Get transaction type breakdown
    const typeBreakdown = await Transaction.aggregate([
      { $match: { userId: user._id, status: 'completed' } },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          totalAmount: {
            $sum: { $add: ['$amount.coins', '$amount.credits', '$amount.quizCredits'] }
          }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const summary = summaryResult || {
      totalTransactions: 0,
      totalEarned: 0,
      totalSpent: 0,
      earnedCoins: 0,
      spentCoins: 0,
      earnedCredits: 0,
      spentCredits: 0
    };

    // Add net balance
    summary.netBalance = summary.totalEarned - summary.totalSpent;
    summary.netCoins = summary.earnedCoins - summary.spentCoins;
    summary.netCredits = summary.earnedCredits - summary.spentCredits;

    return NextResponse.json({
      success: true,
      data: {
        transactions: enhancedTransactions,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          hasNext: page < totalPages,
          hasPrev: page > 1,
          limit
        },
        summary,
        typeBreakdown
      }
    });

  } catch (error) {
    console.error('Get transactions error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch transactions' },
      { status: 500 }
    );
  }
} 