import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../auth/[...nextauth]/route.js';
import NotificationService from '@/services/notificationService.js';

// POST /api/admin/notifications/send - Send notification (admin only)
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Admin access required' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { userIds, title, body: notificationBody, type = 'info', image = '', data = {} } = body;

    if (!userIds || !title || !notificationBody) {
      return NextResponse.json(
        { success: false, message: 'userIds, title, and body are required' },
        { status: 400 }
      );
    }

    const result = await NotificationService.sendBulkNotification(userIds, {
      title,
      body: notificationBody,
      type,
      image,
      data
    }, session.user.id);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Send notification error:', error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
