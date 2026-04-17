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

// GET /api/user/notifications - Get user notifications
export async function GET(request) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 20;
    const type = searchParams.get('type') || 'all';
    const read = searchParams.get('read') || 'all';

    await connectDB();

    // Build match conditions
    const matchConditions = {
      'recipients.userId': user._id
    };

    // Add type filter
    if (type !== 'all') {
      matchConditions.type = type;
    }

    // Add read status filter
    if (read !== 'all') {
      if (read === 'read') {
        matchConditions['recipients.read'] = true;
      } else if (read === 'unread') {
        matchConditions['recipients.read'] = false;
      }
    }

    // Get total count for pagination
    const totalCount = await Notification.countDocuments(matchConditions);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Fetch notifications
    const notifications = await Notification.find(matchConditions)
      .populate('sentBy', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Transform notifications to include user-specific read status
    const transformedNotifications = notifications.map(notification => {
      const userRecipient = notification.recipients.find(
        r => r.userId.toString() === user._id.toString()
      );
      
      return {
        _id: notification._id,
        title: notification.title,
        body: notification.body,
        type: notification.type,
        image: notification.image,
        data: notification.data,
        sentBy: notification.sentBy,
        sentAt: notification.sentAt,
        createdAt: notification.createdAt,
        isRead: userRecipient?.read || false,
        readAt: userRecipient?.readAt,
        delivered: userRecipient?.delivered || false
      };
    });

    // Get unread count
    const unreadCount = await Notification.countDocuments({
      'recipients.userId': user._id,
      'recipients.read': false
    });

    return NextResponse.json({
      success: true,
      data: {
        notifications: transformedNotifications,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          hasNext: page < totalPages,
          hasPrev: page > 1,
          limit
        },
        unreadCount
      }
    });

  } catch (error) {
    console.error('Get user notifications error:', error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
