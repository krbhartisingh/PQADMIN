import { NextResponse } from 'next/server';
import { BlogService } from '@/services/blogService.js';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 50;
    const search = searchParams.get('search') || '';
    const sortBy = searchParams.get('sortBy') || 'order';
    const sortOrder = searchParams.get('sortOrder') || 'asc';

    // Only get active categories for public API
    const result = await BlogService.getCategories({
      page,
      limit,
      search,
      isActive: 'true',
      sortBy,
      sortOrder
    });

    return NextResponse.json(result);

  } catch (error) {
    console.error('Public blog categories API error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch blog categories' },
      { status: 500 }
    );
  }
}
