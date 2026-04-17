import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { connectDB } from '../../../../lib/mongodb.js';
import { Transaction, User, Wallet } from '../../../../models/index.js';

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
    const userId = searchParams.get('userId') || '';
    const type = searchParams.get('type') || 'all';
    const status = searchParams.get('status') || 'all';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    await connectDB();

    // Build match conditions
    const matchConditions = {};

    // User filter
    if (userId) {
      matchConditions.userId = userId;
    }

    // Type filter
    if (type !== 'all') {
      matchConditions.type = type;
    }

    // Status filter
    if (status !== 'all') {
      matchConditions.status = status;
    }

    // Build sort object
    const sortObject = {};
    sortObject[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Get total count
    const totalCount = await Transaction.countDocuments(matchConditions);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Fetch transactions with population
    let query = Transaction.find(matchConditions)
      .populate('userId', 'name phone email')
      .sort(sortObject)
      .skip(skip)
      .limit(limit);

    const transactions = await query.lean();

    // Filter by search after population
    let filteredTransactions = transactions;
    if (search) {
      filteredTransactions = transactions.filter(transaction => 
        transaction.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
        transaction.userId?.phone?.includes(search) ||
        transaction.description?.toLowerCase().includes(search.toLowerCase()) ||
        transaction.transactionId?.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Get summary statistics
    const [summaryResult] = await Transaction.aggregate([
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          successfulTransactions: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          totalAmount: { $sum: '$amount' },
          totalCredits: { $sum: '$credits' }
        }
      }
    ]);

    const summary = summaryResult || {
      totalTransactions: 0,
      successfulTransactions: 0,
      totalAmount: 0,
      totalCredits: 0
    };

    // Get type counts
    const typeCounts = await Transaction.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      }
    ]);

    summary.typeCounts = typeCounts.reduce((acc, item) => {
      acc[item._id] = item;
      return acc;
    }, {});

    // Get status counts
    const statusCounts = await Transaction.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      }
    ]);

    summary.statusCounts = statusCounts.reduce((acc, item) => {
      acc[item._id] = item;
      return acc;
    }, {});

    // Get today's transactions
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [todayStats] = await Transaction.aggregate([
      {
        $match: {
          createdAt: { $gte: today, $lt: tomorrow }
        }
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          amount: { $sum: '$amount' }
        }
      }
    ]);

    summary.todayTransactions = todayStats?.count || 0;
    summary.todayAmount = todayStats?.amount || 0;

    return NextResponse.json({
      success: true,
      data: {
        transactions: filteredTransactions,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount: search ? filteredTransactions.length : totalCount,
          hasNext: page < totalPages,
          hasPrev: page > 1,
          limit
        },
        summary
      }
    });

  } catch (error) {
    console.error('Transactions API error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch transactions' },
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
      type,
      direction,
      amount,
      description,
      metadata,
      relatedTo,
      payment
    } = await request.json();

    if (!userId || !type || !direction) {
      return NextResponse.json(
        { success: false, message: 'User ID, type, and direction are required' },
        { status: 400 }
      );
    }

    // Validate type
    const validTypes = [
      'quiz_reward', 'video_watch', 'referral_bonus', 'daily_bonus', 'subscription_bonus',
      'quiz_generation', 'quiz_enrollment', 'subscription_purchase',
      'admin_adjustment', 'refund'
    ];
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { success: false, message: 'Invalid transaction type' },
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

    // Generate transaction ID
    const transactionId = `TXN${Date.now()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    // Create transaction
    const transactionData = {
      userId,
      type,
      direction,
      amount: {
        coins: amount?.coins || 0,
        credits: amount?.credits || 0,
        quizCredits: amount?.quizCredits || 0
      },
      description: description || `${type.charAt(0).toUpperCase() + type.slice(1)} transaction`,
      metadata: metadata || {},
      relatedTo: relatedTo || {},
      payment: payment || { status: 'completed' },
      status: 'completed' // Default to completed for admin-created transactions
    };

    const newTransaction = new Transaction(transactionData);
    await newTransaction.save();

    // Update user wallet if transaction is successful
    if (newTransaction.status === 'completed') {
      await updateUserWallet(userId, direction, newTransaction.amount);
    }

    // Populate for response
    await newTransaction.populate('userId', 'name phone email');

    return NextResponse.json({
      success: true,
      data: newTransaction,
      message: 'Transaction created successfully'
    });

  } catch (error) {
    console.error('Create transaction error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create transaction' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { transactionId, action, data } = await request.json();

    if (!transactionId || !action) {
      return NextResponse.json(
        { success: false, message: 'Transaction ID and action are required' },
        { status: 400 }
      );
    }

    await connectDB();

    const transaction = await Transaction.findById(transactionId);
    if (!transaction) {
      return NextResponse.json(
        { success: false, message: 'Transaction not found' },
        { status: 404 }
      );
    }

    let updateResult;

    switch (action) {
      case 'update-status':
        if (!data.status) {
          return NextResponse.json(
            { success: false, message: 'Status is required' },
            { status: 400 }
          );
        }

        const oldStatus = transaction.status;
        updateResult = await Transaction.findByIdAndUpdate(
          transactionId,
          { status: data.status },
          { new: true }
        ).populate('userId', 'name phone email');

        // Update wallet if status changed to/from completed
        if (oldStatus !== data.status) {
          if (data.status === 'completed' && oldStatus !== 'completed') {
            // Transaction became successful - update wallet
            await updateUserWallet(transaction.userId, transaction.direction, transaction.amount);
          } else if (oldStatus === 'completed' && data.status !== 'completed') {
            // Transaction became unsuccessful - reverse wallet changes
            const reverseDirection = transaction.direction === 'credit' ? 'debit' : 'credit';
            await updateUserWallet(transaction.userId, reverseDirection, transaction.amount);
          }
        }
        break;

      case 'add-note':
        if (!data.note) {
          return NextResponse.json(
            { success: false, message: 'Note is required' },
            { status: 400 }
          );
        }

        const updatedMetadata = {
          ...transaction.metadata,
          adminNotes: [
            ...(transaction.metadata?.adminNotes || []),
            {
              note: data.note,
              addedBy: session.user.id,
              addedAt: new Date()
            }
          ]
        };

        updateResult = await Transaction.findByIdAndUpdate(
          transactionId,
          { metadata: updatedMetadata },
          { new: true }
        ).populate('userId', 'name phone email');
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
      message: `Transaction ${action} completed successfully`
    });

  } catch (error) {
    console.error('Update transaction error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update transaction' },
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
    const transactionId = searchParams.get('id');

    if (!transactionId) {
      return NextResponse.json(
        { success: false, message: 'Transaction ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    const transaction = await Transaction.findById(transactionId);
    if (!transaction) {
      return NextResponse.json(
        { success: false, message: 'Transaction not found' },
        { status: 404 }
      );
    }

    // Check if transaction can be deleted (only pending/failed transactions)
    if (transaction.status === 'completed') {
      return NextResponse.json(
        { success: false, message: 'Cannot delete completed transactions' },
        { status: 400 }
      );
    }

    // Delete the transaction
    await Transaction.findByIdAndDelete(transactionId);

    return NextResponse.json({
      success: true,
      message: 'Transaction deleted successfully'
    });

  } catch (error) {
    console.error('Delete transaction error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete transaction' },
      { status: 500 }
    );
  }
}

// Helper function to update user wallet
async function updateUserWallet(userId, direction, amount) {
  try {
    let wallet = await Wallet.findOne({ userId });
    
    if (!wallet) {
      // Create wallet if it doesn't exist
      wallet = new Wallet({
        userId,
        coins: 0,
        credits: 0,
        quizGenerationCredits: 5,
        totalEarned: { coins: 0, credits: 0 },
        totalSpent: { coins: 0, credits: 0 }
      });
    }

    if (direction === 'credit') {
      wallet.coins += amount.coins || 0;
      wallet.credits += amount.credits || 0;
      wallet.quizGenerationCredits += amount.quizCredits || 0;
      wallet.totalEarned.coins += amount.coins || 0;
      wallet.totalEarned.credits += amount.credits || 0;
    } else if (direction === 'debit') {
      wallet.coins = Math.max(0, wallet.coins - (amount.coins || 0));
      wallet.credits = Math.max(0, wallet.credits - (amount.credits || 0));
      wallet.quizGenerationCredits = Math.max(0, wallet.quizGenerationCredits - (amount.quizCredits || 0));
      wallet.totalSpent.coins += amount.coins || 0;
      wallet.totalSpent.credits += amount.credits || 0;
    }

    await wallet.save();
  } catch (error) {
    console.error('Error updating wallet:', error);
    throw error;
  }
} 