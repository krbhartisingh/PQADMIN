import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { User } from '../../../../../models/index.js';

export async function GET(request, { params }) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json(
        { success: false, message: 'User ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    // Get user with populated referrer data
    const user = await User.findById(id)
      .select('-password')
      .populate('referredBy', 'name phone referralCode')
      .lean();

    if (!user || user.role !== 'user') {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    // Get additional user data
    const { Wallet, QuizAttempt, Transaction } = await import('../../../../../models/index.js');
    
    const [wallet, quizAttempts, transactions, referrals] = await Promise.all([
      Wallet.findOne({ userId: id }),
      QuizAttempt.countDocuments({ user: id }),
      Transaction.countDocuments({ userId: id }),
      User.countDocuments({ referredBy: id })
    ]);

    const userDetails = {
      ...user,
      wallet: wallet || { balance: 0, quizGenerationCredits: 0 },
      totalQuizAttempts: quizAttempts,
      totalTransactions: transactions,
      actualReferrals: referrals
    };

    return NextResponse.json({
      success: true,
      data: userDetails
    });

  } catch (error) {
    console.error('Get user details error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch user details' },
      { status: 500 }
    );
  }
} 