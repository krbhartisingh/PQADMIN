import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { connectDB } from '../../../../../lib/mongodb.js';
import { BlogCategory } from '../../../../../models/index.js';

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

export async function GET(request, { params }) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { id } = params;

    await connectDB();

    const category = await BlogCategory.findById(id);
    if (!category) {
      return NextResponse.json(
        { success: false, message: 'Blog category not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: category
    });

  } catch (error) {
    console.error('Get blog category error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch blog category' },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { id } = params;
    const updateData = await request.json();

    await connectDB();

    const category = await BlogCategory.findById(id);
    if (!category) {
      return NextResponse.json(
        { success: false, message: 'Blog category not found' },
        { status: 404 }
      );
    }

    // Check for duplicate slug if name is being updated
    if (updateData.name && updateData.name !== category.name) {
      const slug = updateData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      const existingCategory = await BlogCategory.findOne({ 
        slug, 
        _id: { $ne: id } 
      });
      if (existingCategory) {
        return NextResponse.json(
          { success: false, message: 'Category with this name already exists' },
          { status: 400 }
        );
      }
    }

    const updatedCategory = await BlogCategory.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    return NextResponse.json({
      success: true,
      message: 'Blog category updated successfully',
      data: updatedCategory
    });

  } catch (error) {
    console.error('Update blog category error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update blog category' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { id } = params;

    await connectDB();

    // Check if category has blogs
    const { Blog } = await import('../../../../../models/index.js');
    const blogCount = await Blog.countDocuments({ category: id });
    if (blogCount > 0) {
      return NextResponse.json(
        { success: false, message: 'Cannot delete category that has blogs. Please move or delete blogs first.' },
        { status: 400 }
      );
    }

    const category = await BlogCategory.findByIdAndDelete(id);
    if (!category) {
      return NextResponse.json(
        { success: false, message: 'Blog category not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Blog category deleted successfully'
    });

  } catch (error) {
    console.error('Delete blog category error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete blog category' },
      { status: 500 }
    );
  }
}
