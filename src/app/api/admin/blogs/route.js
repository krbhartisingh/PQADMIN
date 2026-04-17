import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { BlogService } from '@/services/blogService.js';
import { authOptions } from '../../auth/[...nextauth]/route.js';

// Helper function to check authentication and get user ID
async function requireAuth() {
  const session = await getServerSession(authOptions);
  
  console.log('Session in requireAuth:', session);
  
  if (!session) {
    return new NextResponse(
      JSON.stringify({ success: false, message: 'Authentication required' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }
  
  if (!session.user || !session.user.id) {
    console.log('Session user or user.id is missing:', session.user);
    return new NextResponse(
      JSON.stringify({ success: false, message: 'User ID not found in session' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }
  
  return session.user.id; // Return user ID for authorization
}

export async function GET(request) {
  // Check authentication
  const authError = await requireAuth();
  if (typeof authError === 'object') return authError;

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 20;
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || 'all';
    const category = searchParams.get('category') || 'all';
    const author = searchParams.get('author') || 'all';
    const isActive = searchParams.get('isActive') || 'all';
    const isFeatured = searchParams.get('isFeatured') || 'all';
    const sortBy = searchParams.get('sortBy') || 'publishedAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    const result = await BlogService.getBlogs({
      page,
      limit,
      search,
      status,
      category,
      author,
      isActive,
      isFeatured,
      sortBy,
      sortOrder
    });

    return NextResponse.json(result);

  } catch (error) {
    console.error('Blogs API error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch blogs' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  // Check authentication
  const userId = await requireAuth();
  if (typeof userId === 'object') return userId;

  try {
    const blogData = await request.json();
    console.log('Creating blog with userId:', userId);
    console.log('Blog data:', blogData);
    
    const result = await BlogService.createBlog(blogData, userId);

    return NextResponse.json(result, { status: 201 });

  } catch (error) {
    console.error('Create blog error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to create blog' },
      { status: 400 }
    );
  }
}

export async function PATCH(request) {
  // Check authentication
  const userId = await requireAuth();
  if (typeof userId === 'object') return userId;

  try {
    const { blogId, action, data } = await request.json();

    if (!blogId || !action) {
      return NextResponse.json(
        { success: false, message: 'Blog ID and action are required' },
        { status: 400 }
      );
    }

    let result;
    switch (action) {
      case 'toggle-status':
        // Get current blog to toggle status
        const currentBlog = await BlogService.getBlogById(blogId);
        const newStatus = currentBlog.data.status === 'published' ? 'draft' : 'published';
        result = await BlogService.updateBlog(blogId, { status: newStatus }, userId);
        break;
      case 'toggle-featured':
        // Get current blog to toggle featured status
        const currentBlogFeatured = await BlogService.getBlogById(blogId);
        result = await BlogService.updateBlog(blogId, { 
          isFeatured: !currentBlogFeatured.data.isFeatured 
        }, userId);
        break;
      case 'update-details':
        result = await BlogService.updateBlog(blogId, data, userId);
        break;
      case 'publish':
        result = await BlogService.updateBlog(blogId, { 
          status: 'published',
          publishedAt: new Date()
        }, userId);
        break;
      case 'unpublish':
        result = await BlogService.updateBlog(blogId, { 
          status: 'draft',
          publishedAt: null
        }, userId);
        break;
      case 'archive':
        result = await BlogService.updateBlog(blogId, { 
          status: 'archived' 
        }, userId);
        break;
      default:
        return NextResponse.json(
          { success: false, message: 'Invalid action' },
          { status: 400 }
        );
    }

    return NextResponse.json(result);

  } catch (error) {
    console.error('Update blog error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update blog' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  // Check authentication
  const userId = await requireAuth();
  if (typeof userId === 'object') return userId;

  try {
    const { searchParams } = new URL(request.url);
    const blogId = searchParams.get('id');

    if (!blogId) {
      return NextResponse.json(
        { success: false, message: 'Blog ID is required' },
        { status: 400 }
      );
    }

    const result = await BlogService.deleteBlog(blogId, userId);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Delete blog error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to delete blog' },
      { status: 500 }
    );
  }
}
