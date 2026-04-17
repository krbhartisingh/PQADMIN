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

// GET /api/user/notifications/[id] - Get single notification
export async function GET(request, { params }) {
  try {
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    const { id } = await params;
    await connectDB();

    const notification = await Notification.findOne({
      _id: id,
      'recipients.userId': user._id
    })
      .populate('sentBy', 'name')
      .lean();

    if (!notification) {
      return NextResponse.json(
        { success: false, message: 'Notification not found' },
        { status: 404 }
      );
    }

    // Transform notification to include user-specific read status
    const userRecipient = notification.recipients.find(
      r => r.userId.toString() === user._id.toString()
    );

    const transformedNotification = {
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

    return NextResponse.json({
      success: true,
      data: {
        notification: transformedNotification
      }
    });

  } catch (error) {
    console.error('Get notification error:', error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
