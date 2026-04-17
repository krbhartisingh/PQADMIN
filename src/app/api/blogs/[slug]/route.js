import { NextResponse } from 'next/server';
import { BlogService } from '@/services/blogService.js';

export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    const result = await BlogService.getBlogById(slug);

    // Only return published and active blogs for public API
    if (result.data.status !== 'published' || !result.data.isActive) {
      return NextResponse.json(
        { success: false, message: 'Blog not found' },
        { status: 404 }
      );
    }

    // Increment view count
    await BlogService.incrementViewCount(result.data._id);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Get public blog error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch blog' },
      { status: 500 }
    );
  }
}
