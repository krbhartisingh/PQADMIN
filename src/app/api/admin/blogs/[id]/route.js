import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { BlogService } from '@/services/blogService.js';

// Helper function to check authentication and get user ID
async function requireAuth() {
  const session = await getServerSession();
  
  if (!session) {
    return new NextResponse(
      JSON.stringify({ success: false, message: 'Authentication required' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }
  
  return session.user.id; // Return user ID for authorization
}

export async function GET(request, { params }) {
  // Check authentication
  const authError = await requireAuth();
  if (typeof authError === 'object') return authError;

  try {
    const { id } = await params;
    const result = await BlogService.getBlogById(id);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Get blog error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch blog' },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  // Check authentication
  const userId = await requireAuth();
  if (typeof userId === 'object') return userId;

  try {
    const { id } = await params;
    const updateData = await request.json();

    const result = await BlogService.updateBlog(id, updateData, userId);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Update blog error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update blog' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  // Check authentication
  const userId = await requireAuth();
  if (typeof userId === 'object') return userId;

  try {
    const { id } = await params;
    const result = await BlogService.deleteBlog(id, userId);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Delete blog error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to delete blog' },
      { status: 500 }
    );
  }
}
