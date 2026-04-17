import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb.js';
import UserDevice from '@/models/UserDevice.js';
import { APIAuthMiddleware } from '@/lib/auth-middleware.js';

// Helper function to get user from request with proper JWT validation
async function getUserFromRequest(request) {
  try {
    const user = await APIAuthMiddleware.authenticateUser(request);
    return user;
  } catch (error) {
    console.error('Authentication error:', error.message);
    return null;
  }
}

// POST /api/user/device/register - Register device for notifications
export async function POST(request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { fcmToken, deviceType = 'web' } = body;

    if (!fcmToken) {
      return NextResponse.json(
        { success: false, message: 'FCM token is required' },
        { status: 400 }
      );
    }

    await connectDB();

    // Find existing device for this user (one user = one device)
    let device = await UserDevice.findOne({
      userId: user._id
    });

    if (device) {
      // Update existing device with new token (app restart/refresh)
      device.fcmToken = fcmToken;
      device.deviceType = deviceType;
      device.isActive = true;
      await device.save();
    } else {
      // Create new device (first time registration)
      device = new UserDevice({
        userId: user._id,
        fcmToken,
        deviceType,
        isActive: true
      });
      await device.save();
    }

    return NextResponse.json({
      success: true,
      message: 'Device registered successfully',
      device
    });

  } catch (error) {
    console.error('Device registration error:', error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
