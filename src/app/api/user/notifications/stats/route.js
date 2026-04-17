import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb.js';
import Notification from '@/models/Notification.js';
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

// GET /api/user/notifications/stats - Get notification statistics
export async function GET(request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    await connectDB();

    // Get total notifications
    const totalNotifications = await Notification.countDocuments({
      'recipients.userId': user._id
    });

    // Get unread notifications
    const unreadNotifications = await Notification.countDocuments({
      'recipients.userId': user._id,
      'recipients.read': false
    });

    // Get read notifications
    const readNotifications = await Notification.countDocuments({
      'recipients.userId': user._id,
      'recipients.read': true
    });

    // Get delivered notifications
    const deliveredNotifications = await Notification.countDocuments({
      'recipients.userId': user._id,
      'recipients.delivered': true
    });

    // Get notifications by type
    const notificationsByType = await Notification.aggregate([
      { $match: { 'recipients.userId': user._id } },
      { $group: { _id: '$type', count: { $sum: 1 } } }
    ]);

    // Get recent notifications (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentNotifications = await Notification.countDocuments({
      'recipients.userId': user._id,
      createdAt: { $gte: sevenDaysAgo }
    });

    return NextResponse.json({
      success: true,
      data: {
        total: totalNotifications,
        unread: unreadNotifications,
        read: readNotifications,
        delivered: deliveredNotifications,
        recent: recentNotifications,
        byType: notificationsByType.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {})
      }
    });

  } catch (error) {
    console.error('Get notification stats error:', error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
