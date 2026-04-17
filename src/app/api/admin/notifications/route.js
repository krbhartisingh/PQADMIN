import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/route.js';
import Notification from '@/models/Notification.js';
import { connectDB } from '@/lib/mongodb.js';

// GET /api/admin/notifications - Get all notifications (admin only)
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Admin access required' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 20;
    const search = searchParams.get('search') || '';
    const type = searchParams.get('type') || 'all';
    const status = searchParams.get('status') || 'all';

    await connectDB();

    // Build match conditions
    const matchConditions = {};

    // Add search filter
    if (search) {
      matchConditions.$or = [
        { title: { $regex: search, $options: 'i' } },
        { body: { $regex: search, $options: 'i' } }
      ];
    }

    // Add type filter
    if (type !== 'all') {
      matchConditions.type = type;
    }

    // Add status filter (this would need to be implemented based on your notification status logic)
    // For now, we'll just return all notifications

    // Get total count for pagination
    const totalCount = await Notification.countDocuments(matchConditions);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Fetch notifications with user population
    const notifications = await Notification.find(matchConditions)
      .populate('userId', 'name phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Add recipient count (for now, each notification is for one user)
    const notificationsWithCount = notifications.map(notification => ({
      ...notification,
      recipientCount: 1
    }));

    return NextResponse.json({
      success: true,
      data: {
        notifications: notificationsWithCount,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          hasNext: page < totalPages,
          hasPrev: page > 1,
          limit
        }
      }
    });

  } catch (error) {
    console.error('Get admin notifications error:', error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
