import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { User, Wallet, Transaction, DeletedAccount } from '../../../../../models/index.js';
import { OTPService, AuthService } from '../../../../../lib/auth-server.js';

export async function POST(request) {
  try {
    const { name, phone, otp, referredBy } = await request.json();

    if (!name || !phone || !otp) {
      return NextResponse.json(
        { success: false, message: 'Name, phone number, and OTP are required' },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if phone number is in deleted accounts
    const deletedAccount = await DeletedAccount.findOne({ phoneNumber: phone });
    if (deletedAccount) {
      return NextResponse.json(
        { success: false, message: 'Your account has been deleted based on your concern.' },
        { status: 403 }
      );
    }

    // Verify OTP
    try {
      await OTPService.verifyOTP(phone, otp, 'register');
    } catch (error) {
      
      // If OTP was already used, check if it was used recently (within last 5 minutes)
      // This handles the case where verify-otp was called before register
      if (error.message.includes('already been used')) {
        const { Otp } = await import('../../../../../models/index.js');
        const recentOtp = await Otp.findOne({
          phone,
          type: 'register',
          otp,
          isUsed: true,
          updatedAt: { $gte: new Date(Date.now() - 5 * 60 * 1000) } // Within last 5 minutes
        }).sort({ updatedAt: -1 });
        
        if (!recentOtp) {
          return NextResponse.json(
            { success: false, message: 'OTP has expired or is invalid. Please request a new OTP.' },
            { status: 400 }
          );
        }
        
      } else {
        return NextResponse.json(
          { success: false, message: error.message },
          { status: 400 }
        );
      }
    }

    // Check if user already exists
    const existingUser = await User.findOne({ phone });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: 'User with this phone number already exists' },
        { status: 400 }
      );
    }

    // Validate referral code if provided
    let referrer = null;
    if (referredBy) {
      referrer = await User.findOne({ referralCode: referredBy });
      if (!referrer) {
        return NextResponse.json(
          { success: false, message: 'Invalid referral code' },
          { status: 400 }
        );
      }
    }

    // Generate referral code for new user
    const referralCode = AuthService.generateReferralCode(name, phone);

    // Create user
    const userData = {
      name,
      phone,
      password: await AuthService.hashPassword(phone), // Use phone as default password
      role: 'user',
      isActive: true,
      accountStatus: 'active',
      phoneVerified: true,
      phoneVerifiedAt: new Date(),
      referralCode,
      referredBy: referrer ? referrer._id : null,
      tempUserExpiresAt: null, // Explicitly set to null for active users
      preferences: {
        language: 'en',
        notifications: true
      },
      stats: {
        totalQuizzes: 0,
        totalScore: 0,
        averageScore: 0,
        quizzesGenerated: 0,
        lastActive: new Date()
      }
    };

    const user = new User(userData);
    await user.save();

    // Create wallet with welcome bonus transaction
    const wallet = new Wallet({
      userId: user._id,
      coins: 100,
      quizGenerationCredits: 5, // Free credits for new users
      totalEarned: { coins: 100 }, // Track welcome bonus in totalEarned
      totalSpent: { coins: 0 },
      isActive: true
    });
    await wallet.save();

    // Create transaction record for welcome bonus
    const welcomeTransaction = new Transaction({
      userId: user._id,
      type: 'admin_adjustment',
      direction: 'credit',
      amount: {
        coins: 100,
        quizCredits: 0
      },
      description: 'Welcome bonus for new user registration',
      balanceAfter: {
        coins: wallet.coins,
        quizCredits: wallet.quizGenerationCredits
      },
      status: 'completed',
      metadata: {
        source: 'welcome_bonus',
        reason: 'new_user_registration'
      }
    });
    await welcomeTransaction.save();

    // Handle referral bonus if applicable
    if (referrer) {
      // Give bonus to referrer
      await Wallet.findOneAndUpdate(
        { userId: referrer._id },
        { 
          $inc: { 
            coins: 100, // Referral bonus
            'totalEarned.coins': 100 
          }
        }
      );

      // Create referral transaction for referrer
      const { Transaction } = await import('../../../../../models/index.js');
      await Transaction.create({
        userId: referrer._id,
        type: 'referral_bonus',
        direction: 'credit',
        amount: { coins: 100, quizCredits: 0 },
        description: `Referral bonus for inviting ${name}`,
        relatedTo: { referralUserId: user._id },
        status: 'completed'
      });

      // Update referrer stats
      await User.findByIdAndUpdate(referrer._id, {
        $inc: { 'stats.totalReferrals': 1 }
      });
    }

    // Clean up OTP
    await OTPService.cleanupOTP(phone, 'register');

    // Generate JWT token for new user
    const tokens = AuthService.generateTokens(user);

    // Return user data (excluding sensitive information)
    const responseUser = {
      id: user._id,
      name: user.name,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      accountStatus: user.accountStatus,
      phoneVerified: user.phoneVerified,
      referralCode: user.referralCode,
      preferences: user.preferences,
      stats: user.stats,
      createdAt: user.createdAt
    };

    return NextResponse.json({
      success: true,
      data: { 
        user: responseUser,
        token: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        wallet: {
          coins: wallet.coins,
          quizGenerationCredits: wallet.quizGenerationCredits
        }
      },
      message: 'Registration successful'
    });

  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Registration failed. Please try again.' },
      { status: 500 }
    );
  }
} 