import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { connectDB } from '../../../../lib/mongodb.js';
import { Wallet, User, Transaction } from '../../../../models/index.js';

// Helper function to check authentication
async function requireAuth() {
  const session = await getServerSession();
  
  if (!session) {
    return new NextResponse(
      JSON.stringify({ success: false, message: 'Authentication required' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }
  
  return null; // No error, continue
}

export async function GET(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 20;
    const search = searchParams.get('search') || '';
    const sortBy = searchParams.get('sortBy') || 'balance';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const minBalance = parseFloat(searchParams.get('minBalance')) || 0;
    const maxBalance = parseFloat(searchParams.get('maxBalance')) || null;

    await connectDB();

    // Build match conditions
    const matchConditions = {};

    // Balance filters
    if (minBalance > 0 || maxBalance !== null) {
      matchConditions.coins = {};
      if (minBalance > 0) matchConditions.coins.$gte = minBalance;
      if (maxBalance !== null) matchConditions.coins.$lte = maxBalance;
    }

    // Build sort object
    const sortObject = {};
    // Handle balance as coins for backward compatibility
    const actualSortBy = sortBy === 'balance' ? 'coins' : sortBy;
    sortObject[actualSortBy] = sortOrder === 'desc' ? -1 : 1;

    // If search is provided, we need to find matching users first, then filter wallets
    let userIds = null;
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      const matchingUsers = await User.find({
        $or: [
          { name: searchRegex },
          { phone: { $regex: search, $options: 'i' } },
          { email: searchRegex }
        ]
      }).select('_id').lean();
      
      userIds = matchingUsers.map(user => user._id);
      
      // If no users match, return empty results
      if (userIds.length === 0) {
        return NextResponse.json({
          success: true,
          data: {
            wallets: [],
            pagination: {
              page: 1,
              limit,
              total: 0,
              totalPages: 0
            },
            summary: {
              totalWallets: 0,
              totalCoins: 0,
              totalCredits: 0,
              totalQuizCredits: 0,
              totalEarnedCoins: 0,
              totalEarnedCredits: 0,
              totalSpentCoins: 0,
              totalSpentCredits: 0,
              avgCoins: 0,
              maxCoins: 0,
              minCoins: 0
            },
            balanceDistribution: []
          }
        });
      }
      
      // Add userId filter to match conditions
      matchConditions.userId = { $in: userIds };
    }

    // Get total count with search filter applied
    const totalCount = await Wallet.countDocuments(matchConditions);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Fetch wallets with population and search filter applied BEFORE pagination
    const wallets = await Wallet.find(matchConditions)
      .populate('userId', 'name phone email createdAt')
      .sort(sortObject)
      .skip(skip)
      .limit(limit)
      .lean();

    // Get summary statistics
    const [summaryResult] = await Wallet.aggregate([
      {
        $group: {
          _id: null,
          totalWallets: { $sum: 1 },
          totalCoins: { $sum: '$coins' },
          totalCredits: { $sum: '$credits' },
          totalQuizCredits: { $sum: '$quizGenerationCredits' },
          totalEarnedCoins: { $sum: '$totalEarned.coins' },
          totalEarnedCredits: { $sum: '$totalEarned.credits' },
          totalSpentCoins: { $sum: '$totalSpent.coins' },
          totalSpentCredits: { $sum: '$totalSpent.credits' },
          avgCoins: { $avg: '$coins' },
          maxCoins: { $max: '$coins' },
          minCoins: { $min: '$coins' }
        }
      }
    ]);

    const summary = summaryResult || {
      totalWallets: 0,
      totalCoins: 0,
      totalCredits: 0,
      totalQuizCredits: 0,
      totalEarnedCoins: 0,
      totalEarnedCredits: 0,
      totalSpentCoins: 0,
      totalSpentCredits: 0,
      avgCoins: 0,
      maxCoins: 0,
      minCoins: 0
    };

    // Get balance distribution
    const balanceDistribution = await Wallet.aggregate([
      {
        $bucket: {
          groupBy: '$coins',
          boundaries: [0, 100, 500, 1000, 5000, 10000, Infinity],
          default: 'Other',
          output: {
            count: { $sum: 1 },
            totalCoins: { $sum: '$coins' }
          }
        }
      }
    ]);

    summary.balanceDistribution = balanceDistribution;

    // Get top wallets
    const topWallets = await Wallet.find()
      .populate('userId', 'name phone')
      .sort({ coins: -1 })
      .limit(5)
      .lean();

    summary.topWallets = topWallets;

    // Get today's wallet activity
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [todayActivity] = await Transaction.aggregate([
      {
        $match: {
          createdAt: { $gte: today, $lt: tomorrow },
          status: 'completed'
        }
      },
      {
        $group: {
          _id: null,
          transactions: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
          credits: {
            $sum: {
              $cond: [
                { $in: ['$type', ['credit', 'reward']] },
                '$amount',
                0
              ]
            }
          },
          debits: {
            $sum: {
              $cond: [
                { $in: ['$type', ['debit', 'quiz_fee', 'withdrawal']] },
                '$amount',
                0
              ]
            }
          }
        }
      }
    ]);

    summary.todayActivity = todayActivity || {
      transactions: 0,
      totalAmount: 0,
      credits: 0,
      debits: 0
    };

    return NextResponse.json({
      success: true,
      data: {
        wallets: wallets,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount: totalCount,
          hasNext: page < totalPages,
          hasPrev: page > 1,
          limit
        },
        summary
      }
    });

  } catch (error) {
    console.error('Wallets API error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch wallets' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const session = await getServerSession();
    const {
      userId,
      initialBalance,
      initialCredits
    } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'User ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    // Validate user exists
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    // Check if wallet already exists
    const existingWallet = await Wallet.findOne({ userId });
    if (existingWallet) {
      return NextResponse.json(
        { success: false, message: 'Wallet already exists for this user' },
        { status: 400 }
      );
    }

    // Create wallet
    const walletData = {
      userId,
      balance: initialBalance || 0,
      credits: initialCredits || 0,
      totalEarned: initialBalance || 0,
      totalSpent: 0
    };

    const newWallet = new Wallet(walletData);
    await newWallet.save();

    // Create initial transaction if balance is provided
    if (initialBalance && initialBalance > 0) {
      const transaction = new Transaction({
        userId,
        type: 'credit',
        amount: initialBalance,
        credits: initialCredits || 0,
        description: 'Initial wallet balance',
        transactionId: `TXN${Date.now()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
        status: 'completed',
        metadata: { source: 'admin_created' },
        createdBy: session.user.id
      });
      await transaction.save();
    }

    // Populate for response
    await newWallet.populate('userId', 'name phone email');

    return NextResponse.json({
      success: true,
      data: newWallet,
      message: 'Wallet created successfully'
    });

  } catch (error) {
    console.error('Create wallet error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create wallet' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const session = await getServerSession();
    const { walletId, action, data } = await request.json();

    if (!walletId || !action) {
      return NextResponse.json(
        { success: false, message: 'Wallet ID and action are required' },
        { status: 400 }
      );
    }

    await connectDB();

    const wallet = await Wallet.findById(walletId);
    if (!wallet) {
      return NextResponse.json(
        { success: false, message: 'Wallet not found' },
        { status: 404 }
      );
    }

    let updateResult;

    switch (action) {
      case 'adjust-balance':
        if (data.amount === undefined || data.type === undefined) {
          return NextResponse.json(
            { success: false, message: 'Amount and type are required for balance adjustment' },
            { status: 400 }
          );
        }

        const adjustmentAmount = parseFloat(data.amount);
        const adjustmentType = data.type; // 'credit' or 'debit'
        const reason = data.reason || 'Admin adjustment';

        // Adjust coins (main balance)
        if (adjustmentType === 'credit') {
          wallet.coins += adjustmentAmount;
          wallet.totalEarned.coins = (wallet.totalEarned.coins || 0) + adjustmentAmount;
        } else if (adjustmentType === 'debit') {
          wallet.coins = Math.max(0, wallet.coins - adjustmentAmount);
          wallet.totalSpent.coins = (wallet.totalSpent.coins || 0) + adjustmentAmount;
        }

        // Adjust quiz generation credits
        if (data.quizCredits) {
          const quizCreditAmount = parseFloat(data.quizCredits);
          if (adjustmentType === 'credit') {
            wallet.quizGenerationCredits += quizCreditAmount;
          } else if (adjustmentType === 'debit') {
            wallet.quizGenerationCredits = Math.max(0, wallet.quizGenerationCredits - quizCreditAmount);
          }
        }

        await wallet.save();

        // Create adjustment transaction
        const adjustmentTransaction = new Transaction({
          userId: wallet.userId,
          type: 'admin_adjustment',
          direction: adjustmentType,
          amount: {
            coins: adjustmentAmount,
            quizCredits: data.quizCredits ? parseFloat(data.quizCredits) : 0
          },
          description: reason,
          status: 'completed',
          metadata: { 
            source: 'admin_adjustment',
            adjustedBy: session.user.id
          },
          balanceAfter: {
            coins: wallet.coins,
            quizCredits: wallet.quizGenerationCredits
          }
        });
        await adjustmentTransaction.save();

        updateResult = await Wallet.findById(walletId).populate('userId', 'name phone email');
        break;

      case 'reset-wallet':
        wallet.coins = 0;
        wallet.quizGenerationCredits = 0;
        wallet.totalEarned = { coins: 0 };
        wallet.totalSpent = { coins: 0 };
        await wallet.save();

        // Create reset transaction
        const resetTransaction = new Transaction({
          userId: wallet.userId,
          type: 'admin_adjustment',
          direction: 'debit',
          amount: {
            coins: 0,
            quizCredits: 0
          },
          description: 'Wallet reset by admin',
          status: 'completed',
          metadata: { 
            source: 'admin_reset',
            resetBy: session.user.id
          },
          balanceAfter: {
            coins: 0,
            quizCredits: 0
          }
        });
        await resetTransaction.save();

        updateResult = await Wallet.findById(walletId).populate('userId', 'name phone email');
        break;

      case 'freeze-wallet':
        wallet.isActive = false;
        await wallet.save();
        updateResult = await Wallet.findById(walletId).populate('userId', 'name phone email');
        break;

      case 'unfreeze-wallet':
        wallet.isActive = true;
        await wallet.save();
        updateResult = await Wallet.findById(walletId).populate('userId', 'name phone email');
        break;

      default:
        return NextResponse.json(
          { success: false, message: 'Invalid action' },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      data: updateResult,
      message: `Wallet ${action} completed successfully`
    });

  } catch (error) {
    console.error('Update wallet error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update wallet' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const walletId = searchParams.get('id');

    if (!walletId) {
      return NextResponse.json(
        { success: false, message: 'Wallet ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    const wallet = await Wallet.findById(walletId);
    if (!wallet) {
      return NextResponse.json(
        { success: false, message: 'Wallet not found' },
        { status: 404 }
      );
    }

    // Check if wallet has balance
    if (wallet.balance > 0) {
      return NextResponse.json(
        { success: false, message: 'Cannot delete wallet with positive balance' },
        { status: 400 }
      );
    }

    // Check for pending transactions
    const pendingTransactions = await Transaction.countDocuments({
      userId: wallet.userId,
      status: { $in: ['pending', 'processing'] }
    });

    if (pendingTransactions > 0) {
      return NextResponse.json(
        { success: false, message: 'Cannot delete wallet with pending transactions' },
        { status: 400 }
      );
    }

    // Delete the wallet
    await Wallet.findByIdAndDelete(walletId);

    return NextResponse.json({
      success: true,
      message: 'Wallet deleted successfully'
    });

  } catch (error) {
    console.error('Delete wallet error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete wallet' },
      { status: 500 }
    );
  }
} 