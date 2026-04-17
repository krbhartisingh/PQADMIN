import { NextResponse } from 'next/server';
import { BlogService } from '@/services/blogService.js';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit')) || 10;

    const result = await BlogService.getRecentBlogs(limit);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Recent blogs API error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch recent blogs' },
      { status: 500 }
    );
  }
}
