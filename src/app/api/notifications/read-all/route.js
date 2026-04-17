import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/route.js';
import NotificationService from '@/services/notificationService.js';

// POST /api/notifications/read-all - Mark all notifications as read
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    const result = await NotificationService.markAllAsRead(session.user.id);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Mark all as read error:', error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
