import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { connectDB } from '@/lib/mongodb.js';
import { Wallet, Transaction, User } from '@/models/index.js';

// Authentication helper
async function requireAuth() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== 'admin') {
    return NextResponse.json(
      { success: false, message: 'Admin access required' },
      { status: 403 }
    );
  }
  return null;
}

/**
 * POST /api/admin/wallets/credits
 * Add or deduct quiz credits from user's wallet
 * Body: { userId, amount, type: 'add' | 'deduct', reason }
 */
export async function POST(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const session = await getServerSession(authOptions);
    const { userId, amount, type, reason } = await request.json();

    // Validate input
    if (!userId || !amount || !type) {
      return NextResponse.json(
        { success: false, message: 'userId, amount, and type are required' },
        { status: 400 }
      );
    }

    if (!['add', 'deduct'].includes(type)) {
      return NextResponse.json(
        { success: false, message: 'Type must be "add" or "deduct"' },
        { status: 400 }
      );
    }

    const creditsAmount = parseInt(amount);
    if (isNaN(creditsAmount) || creditsAmount <= 0) {
      return NextResponse.json(
        { success: false, message: 'Amount must be a positive number' },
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

    // Get or create wallet
    let wallet = await Wallet.findOne({ userId });
    if (!wallet) {
      wallet = new Wallet({
        userId,
        coins: 0,
        quizGenerationCredits: 0,
        totalEarned: { coins: 0 },
        totalSpent: { coins: 0 },
        isActive: true
      });
    }

    const oldBalance = wallet.quizGenerationCredits;

    // Update wallet based on type
    if (type === 'add') {
      wallet.quizGenerationCredits += creditsAmount;
    } else if (type === 'deduct') {
      wallet.quizGenerationCredits = Math.max(0, wallet.quizGenerationCredits - creditsAmount);
    }

    await wallet.save();

    // Create transaction record
    const transaction = new Transaction({
      userId,
      type: 'admin_adjustment',
      direction: type === 'add' ? 'credit' : 'debit',
      amount: {
        coins: 0,
        quizCredits: creditsAmount
      },
      description: reason || `Admin ${type === 'add' ? 'added' : 'deducted'} ${creditsAmount} quiz credits`,
      metadata: {
        adminId: session.user.id,
        adminEmail: session.user.email,
        adjustmentType: type,
        reason: reason || 'Manual adjustment',
        oldBalance,
        newBalance: wallet.quizGenerationCredits
      },
      balanceAfter: {
        coins: wallet.coins,
        quizCredits: wallet.quizGenerationCredits
      },
      status: 'completed'
    });

    await transaction.save();

    return NextResponse.json({
      success: true,
      message: `Successfully ${type === 'add' ? 'added' : 'deducted'} ${creditsAmount} quiz credits`,
      data: {
        userId,
        oldBalance,
        newBalance: wallet.quizGenerationCredits,
        adjustmentAmount: creditsAmount,
        transactionId: transaction._id
      }
    });

  } catch (error) {
    console.error('Adjust credits error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to adjust credits', error: error.message },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/wallets/credits
 * Set exact quiz credit balance for a user
 * Body: { userId, balance, reason }
 */
export async function PATCH(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const session = await getServerSession(authOptions);
    const { userId, balance, reason } = await request.json();

    // Validate input
    if (!userId || balance === undefined) {
      return NextResponse.json(
        { success: false, message: 'userId and balance are required' },
        { status: 400 }
      );
    }

    const newBalance = parseInt(balance);
    if (isNaN(newBalance) || newBalance < 0) {
      return NextResponse.json(
        { success: false, message: 'Balance must be a non-negative number' },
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

    // Get or create wallet
    let wallet = await Wallet.findOne({ userId });
    if (!wallet) {
      wallet = new Wallet({
        userId,
        coins: 0,
        quizGenerationCredits: newBalance,
        totalEarned: { coins: 0 },
        totalSpent: { coins: 0 },
        isActive: true
      });
    } else {
      const oldBalance = wallet.quizGenerationCredits;
      wallet.quizGenerationCredits = newBalance;

      // Create transaction record
      const difference = newBalance - oldBalance;
      const transaction = new Transaction({
        userId,
        type: 'admin_adjustment',
        direction: difference >= 0 ? 'credit' : 'debit',
        amount: {
          coins: 0,
          quizCredits: Math.abs(difference)
        },
        description: reason || `Admin set quiz credits balance to ${newBalance}`,
        metadata: {
          adminId: session.user.id,
          adminEmail: session.user.email,
          adjustmentType: 'set_balance',
          reason: reason || 'Manual balance adjustment',
          oldBalance,
          newBalance
        },
        balanceAfter: {
          coins: wallet.coins,
          quizCredits: newBalance
        },
        status: 'completed'
      });

      await transaction.save();
    }

    await wallet.save();

    return NextResponse.json({
      success: true,
      message: `Successfully set quiz credits balance to ${newBalance}`,
      data: {
        userId,
        newBalance: wallet.quizGenerationCredits
      }
    });

  } catch (error) {
    console.error('Set balance error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to set balance', error: error.message },
      { status: 500 }
    );
  }
}

