import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { BlogService } from '@/services/blogService.js';

// Helper function to check authentication
async function requireAuth() {
  const session = await getServerSession();
  
  if (!session) {
    return new NextResponse(
      JSON.stringify({ success: false, message: 'Authentication required' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }
  
  return null; // No error, continue
}

export async function GET(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 50;
    const search = searchParams.get('search') || '';
    const isActive = searchParams.get('isActive') || 'all';
    const sortBy = searchParams.get('sortBy') || 'order';
    const sortOrder = searchParams.get('sortOrder') || 'asc';

    const result = await BlogService.getCategories({
      page,
      limit,
      search,
      isActive,
      sortBy,
      sortOrder
    });

    return NextResponse.json(result);

  } catch (error) {
    console.error('Blog categories API error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch blog categories' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const categoryData = await request.json();
    
    // Validate required fields
    if (!categoryData.name || categoryData.name.trim() === '') {
      return NextResponse.json(
        { success: false, message: 'Category name is required' },
        { status: 400 }
      );
    }

    console.log('Creating category with data:', categoryData);
    const result = await BlogService.createCategory(categoryData);

    return NextResponse.json(result, { status: 201 });

  } catch (error) {
    console.error('Create blog category error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to create blog category' },
      { status: 400 }
    );
  }
}

export async function PATCH(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { categoryId, action, data } = await request.json();

    if (!categoryId || !action) {
      return NextResponse.json(
        { success: false, message: 'Category ID and action are required' },
        { status: 400 }
      );
    }

    let result;
    switch (action) {
      case 'toggle-status':
        const currentCategory = await BlogService.getCategories({ categoryId });
        result = await BlogService.updateCategory(categoryId, { 
          isActive: !currentCategory.data.categories[0].isActive 
        });
        break;
      case 'update-details':
        result = await BlogService.updateCategory(categoryId, data);
        break;
      case 'reorder':
        if (typeof data.order === 'number') {
          result = await BlogService.updateCategory(categoryId, { order: data.order });
        } else {
          return NextResponse.json(
            { success: false, message: 'Valid order number is required' },
            { status: 400 }
          );
        }
        break;
      default:
        return NextResponse.json(
          { success: false, message: 'Invalid action' },
          { status: 400 }
        );
    }

    return NextResponse.json(result);

  } catch (error) {
    console.error('Update blog category error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update blog category' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('id');

    if (!categoryId) {
      return NextResponse.json(
        { success: false, message: 'Category ID is required' },
        { status: 400 }
      );
    }

    const result = await BlogService.deleteCategory(categoryId);

    return NextResponse.json(result);

  } catch (error) {
    console.error('Delete blog category error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to delete blog category' },
      { status: 500 }
    );
  }
}
