import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { connectDB } from '../../../../lib/mongodb.js';
import { User } from '../../../../models/index.js';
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

    await connectDB();

    // Build match conditions for admins only
    const matchConditions = {
      role: 'admin',
      accountStatus: { $ne: 'temp' }
    };

    // Add search filter
    if (search) {
      matchConditions.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    // Add status filter
    if (status !== 'all') {
      if (status === 'active') {
        matchConditions.isActive = true;
        matchConditions.accountStatus = 'active';
      } else if (status === 'inactive') {
        matchConditions.isActive = false;
      }
    }

    // Get total count
    const totalCount = await User.countDocuments(matchConditions);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Fetch admins
    const admins = await User.find(matchConditions)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Add formatted last active
    const adminsWithFormatted = admins.map(admin => ({
      ...admin,
      lastActiveFormatted: admin.stats?.lastActive 
        ? new Date(admin.stats.lastActive).toLocaleDateString()
        : 'Never'
    }));

    // Get summary statistics
    const [summaryResult] = await User.aggregate([
      { $match: { role: 'admin', accountStatus: { $ne: 'temp' } } },
      {
        $group: {
          _id: null,
          totalAdmins: { $sum: 1 },
          activeAdmins: {
            $sum: {
              $cond: [{ $and: [{ $eq: ['$isActive', true] }, { $eq: ['$accountStatus', 'active'] }] }, 1, 0]
            }
          },
          superAdmins: {
            $sum: {
              $cond: [{ $eq: ['$adminLevel', 'super'] }, 1, 0]
            }
          },
          recentlyActive: {
            $sum: {
              $cond: [
                { $gte: ['$stats.lastActive', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)] },
                1,
                0
              ]
            }
          }
        }
      }
    ]);

    const summary = summaryResult || { 
      totalAdmins: 0, 
      activeAdmins: 0, 
      superAdmins: 0, 
      recentlyActive: 0 
    };

    return NextResponse.json({
      success: true,
      data: {
        admins: adminsWithFormatted,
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
    console.error('Admins API error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch admins' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const requestData = await request.json();
    const { name, phone, adminLevel = 'standard', permissions = [] } = requestData;
    const adminPassword = requestData.password || '123456789';

    if (!name || !phone) {
      return NextResponse.json(
        { success: false, message: 'Name and phone are required' },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if admin already exists
    const existingUser = await User.findOne({ phone });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: 'User with this phone number already exists' },
        { status: 400 }
      );
    }

    // Generate referral code
    const referralCode = AuthService.generateReferralCode(name, phone);

    // Hash the password
    const hashedPassword = await AuthService.hashPassword(adminPassword);

    // Create admin user
    const adminData = {
      name,
      phone,
      password: hashedPassword,
      role: 'admin',
      adminLevel,
      permissions,
      isActive: true,
      accountStatus: 'active',
      phoneVerified: true,
      referralCode,
      preferences: {
        language: 'en',
        notifications: true
      },
      stats: {
        lastActive: new Date()
      }
    };

    const admin = new User(adminData);
    await admin.save();

    // Remove password from response for security
    const responseData = admin.toObject();
    delete responseData.password;

    return NextResponse.json({
      success: true,
      data: responseData,
      message: 'Admin created successfully'
    });

  } catch (error) {
    console.error('Create admin error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create admin' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { adminId, action, data } = await request.json();

    if (!adminId || !action) {
      return NextResponse.json(
        { success: false, message: 'Admin ID and action are required' },
        { status: 400 }
      );
    }

    await connectDB();

    const admin = await User.findById(adminId);
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Admin not found' },
        { status: 404 }
      );
    }

    let updateResult;

    switch (action) {
      case 'toggle-status':
        updateResult = await User.findByIdAndUpdate(
          adminId,
          { isActive: !admin.isActive },
          { new: true, select: '-password' }
        );
        break;

      case 'update-profile':
        const allowedFields = ['name', 'phone', 'adminLevel', 'permissions'];
        const updateData = {};
        
        allowedFields.forEach(field => {
          if (data[field] !== undefined) {
            updateData[field] = data[field];
          }
        });

        updateResult = await User.findByIdAndUpdate(
          adminId,
          updateData,
          { new: true, select: '-password' }
        );
        break;

      case 'reset-password':
        // For OTP-based system
        return NextResponse.json({
          success: true,
          message: 'Password reset OTP would be sent to admin phone'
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
      message: `Admin ${action} completed successfully`
    });

  } catch (error) {
    console.error('Update admin error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update admin' },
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
    const adminId = searchParams.get('id');

    if (!adminId) {
      return NextResponse.json(
        { success: false, message: 'Admin ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    const admin = await User.findById(adminId);
    if (!admin || admin.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Admin not found' },
        { status: 404 }
      );
    }

    // Delete the admin
    await User.findByIdAndDelete(adminId);

    return NextResponse.json({
      success: true,
      message: 'Admin deleted successfully'
    });

  } catch (error) {
    console.error('Delete admin error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete admin' },
      { status: 500 }
    );
  }
} 