import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { connectDB } from '../../../../lib/mongodb.js';
import { Category } from '../../../../models/index.js';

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
    const limit = parseInt(searchParams.get('limit')) || 50; // Higher limit for categories
    const search = searchParams.get('search') || '';
    const type = searchParams.get('type') || 'all';
    const isActive = searchParams.get('isActive') || 'all';
    const sortBy = searchParams.get('sortBy') || 'order';
    const sortOrder = searchParams.get('sortOrder') || 'asc';

    await connectDB();

    // Build match conditions
    const matchConditions = {};

    // Search filter
    if (search) {
      matchConditions.name = { $regex: search, $options: 'i' };
    }

    // Type filter
    if (type !== 'all') {
      matchConditions.type = type;
    }

    // Active filter
    if (isActive !== 'all') {
      matchConditions.isActive = isActive === 'true';
    }

    // Build sort object
    const sortObject = {};
    sortObject[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Get total count
    const totalCount = await Category.countDocuments(matchConditions);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Fetch categories with population of related arrays
    const categories = await Category.find(matchConditions)
      .populate('boardIds', 'name type')
      .populate('subjectIds', 'name type')
      .populate('topicIds', 'name type')
      .sort(sortObject)
      .skip(skip)
      .limit(limit)
      .lean();

    // Add additional fields for counts
    const categoriesWithExtra = categories.map(category => {
      return {
        ...category,
        boardCount: category.boardIds?.length || 0,
        subjectCount: category.subjectIds?.length || 0,
        topicCount: category.topicIds?.length || 0
      };
    });

    // Get summary statistics
    const [summaryResult] = await Category.aggregate([
      {
        $group: {
          _id: null,
          totalCategories: { $sum: 1 },
          activeCategories: {
            $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
          }
        }
      }
    ]);

    const summary = summaryResult || {
      totalCategories: 0,
      activeCategories: 0
    };

    // Get type counts
    const typeCounts = await Category.aggregate([
      {
        $group: {
          _id: '$type',
          total: { $sum: 1 },
          active: {
            $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
          }
        }
      }
    ]);

    summary.typeCounts = typeCounts.reduce((acc, item) => {
      acc[item._id] = item;
      return acc;
    }, {});

    return NextResponse.json({
      success: true,
      data: {
        categories: categoriesWithExtra,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          hasNext: page < totalPages,
          hasPrev: page > 1,
          limit
        },
        summary
      }
    });

  } catch (error) {
    console.error('Categories API error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { name, type, icon, boardIds, subjectIds, topicIds, duration, order } = await request.json();

    if (!name || !type) {
      return NextResponse.json(
        { success: false, message: 'Name and type are required' },
        { status: 400 }
      );
    }

    // Validate type
    const validTypes = ['exam', 'board', 'subject', 'topic', 'language', 'quiztimer'];
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { success: false, message: 'Invalid category type' },
        { status: 400 }
      );
    }

    // Validate duration for quiztimer type
    if (type === 'quiztimer' && (!duration || duration <= 0)) {
      return NextResponse.json(
        { success: false, message: 'Duration is required for quiztimer type' },
        { status: 400 }
      );
    }

    await connectDB();

    // Check for duplicate name within same type
    const duplicateQuery = { 
      name: name.trim(), 
      type
    };
    
    const existingCategory = await Category.findOne(duplicateQuery);
    if (existingCategory) {
      return NextResponse.json(
        { success: false, message: 'Category with this name already exists for this type' },
        { status: 400 }
      );
    }

    // Validate related category IDs exist if provided
    if (boardIds && boardIds.length > 0) {
      const boardCount = await Category.countDocuments({ 
        _id: { $in: boardIds }, 
        type: 'board' 
      });
      if (boardCount !== boardIds.length) {
        return NextResponse.json(
          { success: false, message: 'Some board categories not found' },
          { status: 400 }
        );
      }
    }

    if (subjectIds && subjectIds.length > 0) {
      const subjectCount = await Category.countDocuments({ 
        _id: { $in: subjectIds }, 
        type: 'subject' 
      });
      if (subjectCount !== subjectIds.length) {
        return NextResponse.json(
          { success: false, message: 'Some subject categories not found' },
          { status: 400 }
        );
      }
    }

    if (topicIds && topicIds.length > 0) {
      const topicCount = await Category.countDocuments({ 
        _id: { $in: topicIds }, 
        type: 'topic' 
      });
      if (topicCount !== topicIds.length) {
        return NextResponse.json(
          { success: false, message: 'Some topic categories not found' },
          { status: 400 }
        );
      }
    }

    // Create category
    const categoryData = {
      name: name.trim(),
      type,
      icon: icon || null,
      boardIds: boardIds || [],
      subjectIds: subjectIds || [],
      topicIds: topicIds || [],
      isActive: true,
      order: order || 0
    };

    if (type === 'quiztimer') {
      categoryData.duration = duration;
    }

    const newCategory = new Category(categoryData);
    await newCategory.save();

    // Populate related categories for response
    await newCategory.populate([
      { path: 'boardIds', select: 'name type' },
      { path: 'subjectIds', select: 'name type' },
      { path: 'topicIds', select: 'name type' }
    ]);

    return NextResponse.json({
      success: true,
      message: 'Category created successfully',
      data: newCategory
    });

  } catch (error) {
    console.error('Create category error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create category' },
      { status: 500 }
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

    await connectDB();

    const category = await Category.findById(categoryId);
    if (!category) {
      return NextResponse.json(
        { success: false, message: 'Category not found' },
        { status: 404 }
      );
    }

    let updateData = {};
    let message = '';

    switch (action) {
      case 'toggle-status':
        updateData = { isActive: !category.isActive };
        message = `Category ${updateData.isActive ? 'activated' : 'deactivated'} successfully`;
        break;

      case 'update-details':
        updateData = {};
        if (data.name) {
          // Check for duplicate name
          const duplicateQuery = { 
            name: data.name.trim(), 
            type: data.type || category.type,
            _id: { $ne: categoryId }
          };
          
          const existingCategory = await Category.findOne(duplicateQuery);
          if (existingCategory) {
            return NextResponse.json(
              { success: false, message: 'Category with this name already exists for this type' },
              { status: 400 }
            );
          }
          updateData.name = data.name.trim();
        }
        if (data.icon !== undefined) updateData.icon = data.icon;
        if (data.boardIds !== undefined) updateData.boardIds = data.boardIds || [];
        if (data.subjectIds !== undefined) updateData.subjectIds = data.subjectIds || [];
        if (data.topicIds !== undefined) updateData.topicIds = data.topicIds || [];
        if (data.duration !== undefined && category.type === 'quiztimer') updateData.duration = data.duration;
        if (data.order !== undefined) updateData.order = data.order;
        message = 'Category updated successfully';
        break;

      case 'reorder':
        if (typeof data.order === 'number') {
          updateData = { order: data.order };
          message = 'Category order updated successfully';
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

    const updatedCategory = await Category.findByIdAndUpdate(
      categoryId,
      updateData,
      { new: true }
    ).populate([
      { path: 'boardIds', select: 'name type' },
      { path: 'subjectIds', select: 'name type' },
      { path: 'topicIds', select: 'name type' }
    ]);

    return NextResponse.json({
      success: true,
      message,
      data: updatedCategory
    });

  } catch (error) {
    console.error('Category update error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update category' },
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

    await connectDB();

    const category = await Category.findById(categoryId);
    if (!category) {
      return NextResponse.json(
        { success: false, message: 'Category not found' },
        { status: 404 }
      );
    }

    // Check if category is referenced in other categories
    const referencedInExams = await Category.countDocuments({ 
      $or: [
        { boardIds: categoryId },
        { subjectIds: categoryId }
      ]
    });
    
    const referencedInSubjects = await Category.countDocuments({ 
      topicIds: categoryId 
    });

    if (referencedInExams > 0 || referencedInSubjects > 0) {
      return NextResponse.json(
        { success: false, message: 'Cannot delete category that is referenced by other categories. Please remove references first.' },
        { status: 400 }
      );
    }

    await Category.findByIdAndDelete(categoryId);

    return NextResponse.json({
      success: true,
      message: 'Category deleted successfully'
    });

  } catch (error) {
    console.error('Delete category error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete category' },
      { status: 500 }
    );
  }
} 