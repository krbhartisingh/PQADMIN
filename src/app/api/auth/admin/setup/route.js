import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { User } from '../../../../../models/index.js';
import { AuthService, OTPService } from '../../../../../lib/auth-server.js';

export async function POST(request) {
  try {
    const { name, phone, otp } = await request.json();

    if (!name || !phone || !otp) {
      return NextResponse.json(
        { success: false, message: 'Name, phone number, and OTP are required' },
        { status: 400 }
      );
    }

    await connectDB();

    // First, verify that setup is still required
    const adminCount = await User.countDocuments({ 
      role: 'admin', 
      accountStatus: 'active',
      phoneVerified: true 
    });
    if (adminCount > 0) {
      return NextResponse.json(
        { success: false, message: 'Admin setup has already been completed' },
        { status: 400 }
      );
    }

    // Verify OTP using your existing OTP service
    try {
      await OTPService.verifyOTP(phone, otp, 'setup');
    } catch (error) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 400 }
      );
    }

    // Check if temp user exists, otherwise create new admin
    let adminUser = await User.findOne({ phone: phone });
    
    if (adminUser) {
      // If temp user exists, activate and convert to admin
      if (adminUser.accountStatus === 'temp') {
        adminUser.name = name.trim();
        adminUser.role = 'admin';
        adminUser.adminLevel = 'super';
        adminUser.permissions = [
          'user_management',
          'quiz_management', 
          'analytics',
          'settings',
          'admin_management'
        ];
        adminUser.setupAdmin = true;
        adminUser.accountStatus = 'active';
        adminUser.phoneVerified = true;
        adminUser.phoneVerifiedAt = new Date();
        adminUser.tempUserExpiresAt = null; // Remove temp expiry
        adminUser.isActive = true;
        adminUser.stats.lastActive = new Date();
        
        await adminUser.save();
      } else {
        return NextResponse.json(
          { success: false, message: 'User with this phone number already exists and is active' },
          { status: 400 }
        );
      }
    } else {
      // Create new admin user
      adminUser = new User({
        name: name.trim(),
        phone: phone,
        password: await AuthService.hashPassword(phone), // Default password
        role: 'admin',
        adminLevel: 'super', // Super admin for the first admin
        permissions: [
          'user_management',
          'quiz_management', 
          'analytics',
          'settings',
          'admin_management'
        ],
        setupAdmin: true, // Mark as setup admin
        accountStatus: 'active', // Active admin
        phoneVerified: true,
        phoneVerifiedAt: new Date(),
        isActive: true,
        stats: {
          lastActive: new Date()
        }
      });

      await adminUser.save();
    }

    return NextResponse.json({
      success: true,
      message: 'Admin account created successfully',
      admin: {
        id: adminUser._id,
        name: adminUser.name,
        phone: adminUser.phone,
        role: adminUser.role,
        adminLevel: adminUser.adminLevel
      }
    });

  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
} 