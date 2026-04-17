import { NextResponse } from 'next/server';
import { BlogService } from '@/services/blogService.js';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 20;
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || 'all';
    const sortBy = searchParams.get('sortBy') || 'publishedAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    // Only get published and active blogs for public API
    const result = await BlogService.getBlogs({
      page,
      limit,
      search,
      status: 'published',
      category,
      isActive: 'true',
      sortBy,
      sortOrder
    });

    return NextResponse.json(result);

  } catch (error) {
    console.error('Public blogs API error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch blogs' },
      { status: 500 }
    );
  }
}
