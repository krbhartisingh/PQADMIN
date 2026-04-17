import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../auth/[...nextauth]/route.js';
import NotificationService from '@/services/notificationService.js';

// POST /api/notifications/[id]/read - Mark notification as read
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const result = await NotificationService.markAsRead(id, session.user.id);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Mark as read error:', error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
