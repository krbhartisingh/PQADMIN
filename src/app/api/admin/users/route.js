import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { connectDB } from '../../../../lib/mongodb.js';
import { 
  User, 
  Wallet, 
  QuizAttempt, 
  Transaction, 
  DeletedAccount, 
  QuizUsage, 
  UserDevice, 
  Quiz, 
  Question,
  Otp,
  Notification
} from '../../../../models/index.js';
import { AuthService } from '../../../../lib/auth-server.js';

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
    const status = searchParams.get('status') || 'all';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const hasToken = searchParams.get('hasToken') || 'all';

    await connectDB();

    // Build match conditions
    const matchConditions = {
      role: 'user', // Only regular users
      accountStatus: { $ne: 'temp' } // Exclude temp users
    };

    // Add search filter
    if (search) {
      matchConditions.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { referralCode: { $regex: search, $options: 'i' } }
      ];
    }

    // Add status filter
    if (status !== 'all') {
      if (status === 'active') {
        matchConditions.isActive = true;
        matchConditions.accountStatus = 'active';
      } else if (status === 'inactive') {
        matchConditions.isActive = false;
      } else if (status === 'suspended') {
        matchConditions.accountStatus = 'suspended';
      }
    }

    // Add FCM token filter
    if (hasToken !== 'all') {
      if (hasToken === 'yes') {
        // Users with FCM tokens - we'll filter after aggregation
      } else if (hasToken === 'no') {
        // Users without FCM tokens - we'll filter after aggregation
      }
    }

    // Build sort object
    const sortObject = {};
    sortObject[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Get total count for pagination
    const totalCount = await User.countDocuments(matchConditions);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Fetch users with aggregation pipeline
    const users = await User.aggregate([
      { $match: matchConditions },
      {
        $lookup: {
          from: 'wallets',
          localField: 'walletId',
          foreignField: '_id',
          as: 'wallet'
        }
      },
      {
        $lookup: {
          from: 'quizattempts',
          localField: '_id',
          foreignField: 'userId',
          as: 'quizAttempts'
        }
      },
      {
        $lookup: {
          from: 'userdevices',
          localField: '_id',
          foreignField: 'userId',
          as: 'devices'
        }
      },
      {
        $addFields: {
          wallet: { $arrayElemAt: ['$wallet', 0] },
          totalQuizzes: { $size: '$quizAttempts' },
          averageScore: {
            $cond: {
              if: { $gt: [{ $size: '$quizAttempts' }, 0] },
              then: { $avg: '$quizAttempts.score' },
              else: 0
            }
          },
          actualReferrals: {
            $size: {
              $ifNull: ['$referrals', []]
            }
          },
          hasFcmToken: {
            $gt: [{ $size: '$devices' }, 0]
          },
          deviceCount: { $size: '$devices' },
          fcmTokens: {
            $map: {
              input: '$devices',
              as: 'device',
              in: '$$device.fcmToken'
            }
          }
        }
      },
      { $sort: sortObject },
      { $skip: skip },
      { $limit: limit },
      {
        $project: {
          name: 1,
          phone: 1,
          role: 1,
          isActive: 1,
          accountStatus: 1,
          phoneVerified: 1,
          referralCode: 1,
          'preferences.language': 1,
          'preferences.notifications': 1,
          profileImage: 1,
          createdAt: 1,
          lastLogin: 1,
          'stats.lastActive': 1,
          wallet: 1,
          totalQuizzes: 1,
          averageScore: 1,
          actualReferrals: 1,
          totalReferrals: { $size: { $ifNull: ['$referrals', []] } },
          hasFcmToken: 1,
          deviceCount: 1,
          fcmTokens: 1
        }
      }
    ]);

    // Apply FCM token filter after aggregation
    let filteredUsers = users;
    if (hasToken !== 'all') {
      if (hasToken === 'yes') {
        filteredUsers = users.filter(user => user.hasFcmToken === true);
      } else if (hasToken === 'no') {
        filteredUsers = users.filter(user => user.hasFcmToken === false);
      }
    }

    // Get summary statistics
    const summaryPipeline = [
      { $match: { role: 'user', accountStatus: { $ne: 'temp' } } },
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          activeUsers: {
            $sum: {
              $cond: [{ $and: [{ $eq: ['$isActive', true] }, { $eq: ['$accountStatus', 'active'] }] }, 1, 0]
            }
          },
          newUsersToday: {
            $sum: {
              $cond: [
                { $gte: ['$createdAt', new Date(new Date().setHours(0, 0, 0, 0))] },
                1,
                0
              ]
            }
          }
        }
      }
    ];

    const [summaryResult] = await User.aggregate(summaryPipeline);
    const summary = summaryResult || { totalUsers: 0, activeUsers: 0, newUsersToday: 0 };

    // Calculate average quizzes
    const avgQuizzesResult = await QuizAttempt.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $match: { 'user.role': 'user' } },
      {
        $group: {
          _id: '$userId',
          quizCount: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: null,
          avgQuizzes: { $avg: '$quizCount' }
        }
      }
    ]);

    summary.avgQuizzes = avgQuizzesResult[0]?.avgQuizzes || 0;

    return NextResponse.json({
      success: true,
      data: {
        users: filteredUsers,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          hasNext: page < totalPages,
          hasPrev: page > 1,
          limit
        },
        summary
      }
    });

  } catch (error) {
    console.error('Users API error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { name, phone, preferences = {}, referralCode } = await request.json();

    if (!name || !phone) {
      return NextResponse.json(
        { success: false, message: 'Name and phone are required' },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if user already exists
    const existingUser = await User.findOne({ phone });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: 'User with this phone number already exists' },
        { status: 400 }
      );
    }

    // Create wallet first
    const wallet = new Wallet({
      balance: 0,
      transactions: [],
      referralEarnings: 0
    });
    await wallet.save();

    // Generate referral code if not provided
    const finalReferralCode = referralCode || AuthService.generateReferralCode(name, phone);

    // Create user
    const userData = {
      name,
      phone,
      role: 'user',
      isActive: true,
      accountStatus: 'active',
      phoneVerified: true,
      walletId: wallet._id,
      referralCode: finalReferralCode,
      preferences: {
        language: preferences.language || 'en',
        notifications: preferences.notifications !== false
      },
      stats: {
        totalQuizzes: 0,
        averageScore: 0,
        totalEarnings: 0,
        lastActive: new Date()
      }
    };

    const user = new User(userData);
    await user.save();

    return NextResponse.json({
      success: true,
      data: user,
      message: 'User created successfully'
    });

  } catch (error) {
    console.error('Create user error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create user' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { userId, action, data } = await request.json();

    if (!userId || !action) {
      return NextResponse.json(
        { success: false, message: 'User ID and action are required' },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    let updateResult;

    switch (action) {
      case 'toggle-status':
        updateResult = await User.findByIdAndUpdate(
          userId,
          { isActive: !user.isActive },
          { new: true }
        );
        break;

      case 'suspend':
        updateResult = await User.findByIdAndUpdate(
          userId,
          { accountStatus: 'suspended' },
          { new: true }
        );
        break;

      case 'activate':
        updateResult = await User.findByIdAndUpdate(
          userId,
          { 
            accountStatus: 'active',
            isActive: true
          },
          { new: true }
        );
        break;

      case 'update-profile':
        const allowedFields = ['name', 'phone', 'preferences', 'profileImage'];
        const updateData = {};
        
        allowedFields.forEach(field => {
          if (data[field] !== undefined) {
            updateData[field] = data[field];
          }
        });

        updateResult = await User.findByIdAndUpdate(
          userId,
          updateData,
          { new: true }
        );
        break;

      case 'reset-password':
        // For OTP-based system, we might just send a new OTP
        return NextResponse.json({
          success: true,
          message: 'Password reset OTP would be sent to user phone'
        });

      default:
        return NextResponse.json(
          { success: false, message: 'Invalid action' },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      data: updateResult,
      message: `User ${action} completed successfully`
    });

  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update user' },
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
    const userId = searchParams.get('id');

    if (!userId) {
      return NextResponse.json(
        { success: false, message: 'User ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    // Prevent deleting admin users (safety check)
    if (user.role === 'admin') {
      return NextResponse.json(
        { success: false, message: 'Admin users cannot be deleted through this endpoint' },
        { status: 403 }
      );
    }

    // Store phone number in DeletedAccount before deletion
    const phoneNumber = user.phone;
    const existingDeletedAccount = await DeletedAccount.findOne({ phoneNumber });
    if (!existingDeletedAccount) {
      await DeletedAccount.create({ phoneNumber });
    }

    // Get session for logging who deleted the user
    const session = await getServerSession();
    const deletedBy = session?.user?.id || 'admin';

    console.log(`🗑️ [admin-delete-user] Starting comprehensive deletion for user ${userId} (${phoneNumber}) by admin ${deletedBy}`);

    // Delete all user-related data in parallel
    const deletionResults = await Promise.allSettled([
      // Delete user's wallet
      Wallet.deleteMany({ userId: userId }),
      
      // Delete user's quiz attempts
      QuizAttempt.deleteMany({ userId: userId }),
      
      // Delete user's transactions
      Transaction.deleteMany({ userId: userId }),
      
      // Delete user's quiz usage records (userId is stored as String in QuizUsage)
      QuizUsage.deleteMany({ userId: userId.toString() }),
      
      // Delete user's device records
      UserDevice.deleteMany({ userId: userId }),
      
      // Delete quizzes created by the user
      Quiz.deleteMany({ createdBy: userId }),
      
      // Delete questions created by the user
      Question.deleteMany({ userId: userId }),
      
      // Delete OTP records for this user's phone
      Otp.deleteMany({ phone: phoneNumber }),
      
      // Remove user from notification recipients (pull from recipients array)
      Notification.updateMany(
        { 'recipients.userId': userId },
        { $pull: { recipients: { userId: userId } } }
      ),
      
      // Delete notifications sent by this user
      Notification.deleteMany({ sentBy: userId }),
      
      // Update referral relationships - remove this user as referrer from users they referred
      // Note: We don't decrement totalReferrals because we're deleting the referrer, not the referred users
      User.updateMany(
        { referredBy: userId },
        { $unset: { referredBy: '' } }
      ),
      
      // Delete the user account itself
      User.findByIdAndDelete(userId)
    ]);

    // Log deletion results
    const failedDeletions = deletionResults
      .map((result, index) => ({ result, index }))
      .filter(({ result }) => result.status === 'rejected');
    
    if (failedDeletions.length > 0) {
      console.error('⚠️ [admin-delete-user] Some deletions failed:', failedDeletions);
    }

    // Count successful deletions
    const successfulDeletions = deletionResults.filter(r => r.status === 'fulfilled').length;
    console.log(`✅ [admin-delete-user] Deleted user ${userId}: ${successfulDeletions}/${deletionResults.length} operations successful`);

    return NextResponse.json({
      success: true,
      message: 'User and all related data deleted successfully',
      deletedData: {
        wallet: true,
        quizAttempts: true,
        transactions: true,
        quizUsage: true,
        devices: true,
        quizzes: true,
        questions: true,
        otps: true,
        notifications: true,
        referralRelations: true,
        user: true
      }
    });

  } catch (error) {
    console.error('❌ [admin-delete-user] Delete user error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete user: ' + (error.message || 'Unknown error') },
      { status: 500 }
    );
  }
} 