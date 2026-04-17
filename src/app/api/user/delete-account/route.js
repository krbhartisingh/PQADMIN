import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/mongodb.js';
import { User, Wallet, QuizAttempt, Transaction, DeletedAccount, QuizUsage, UserDevice, Quiz, Question } from '../../../../models/index.js';
import { AuthService, OTPService } from '../../../../lib/auth-server.js';

export async function POST(request) {
  try {
    const { phone, otp } = await request.json();

    if (!phone || !otp) {
      return NextResponse.json(
        { success: false, message: 'Phone number and OTP are required' },
        { status: 400 }
      );
    }

    await connectDB();

    const sanitizedPhone = AuthService.sanitizePhone(phone);

    // Verify OTP using existing service (using 'login' type since we sent it as login)
    const otpDoc = await OTPService.verifyOTP(sanitizedPhone, otp, 'login');

    // Find the active user (only regular users, not admins)
    const user = await User.findOne({ 
      phone: sanitizedPhone, 
      accountStatus: 'active',
      phoneVerified: true,
      role: 'user' // Only allow regular users to delete accounts, not admins
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found or admin accounts cannot be deleted' },
        { status: 404 }
      );
    }

    // Store phoneNumber in DeletedAccount before deletion
    const phoneNumber = user.phone;
    
    // Check if phoneNumber already exists in DeletedAccount (shouldn't happen, but safety check)
    const existingDeletedAccount = await DeletedAccount.findOne({ phoneNumber });
    if (!existingDeletedAccount) {
      await DeletedAccount.create({ phoneNumber });
    }

    // Hard delete - completely remove user and all related data
    const userId = user._id;

    // Delete all user related data
    await Promise.all([
      // Delete user's wallet
      Wallet.deleteMany({ userId: userId }),
      
      // Delete user's quiz attempts
      QuizAttempt.deleteMany({ userId: userId }),
      
      // Delete user's transactions
      Transaction.deleteMany({ userId: userId }),
      
      // Delete user's quiz usage records
      QuizUsage.deleteMany({ userId: userId.toString() }),
      
      // Delete user's device records
      UserDevice.deleteMany({ userId: userId }),
      
      // Delete quizzes created by the user
      Quiz.deleteMany({ createdBy: userId }),
      
      // Delete questions created by the user
      Question.deleteMany({ userId: userId }),
      
      // Delete the user account itself
      User.findByIdAndDelete(userId)
    ]);

    return NextResponse.json({
      success: true,
      message: 'Account deleted successfully'
    });

  } catch (error) {
    console.error('Delete account error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to delete account' },
      { status: 500 }
    );
  }
}
