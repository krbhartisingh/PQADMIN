import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { Category } from '../../../../../models/index.js';
import mongoose from 'mongoose';

export async function GET(request, { params }) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Category ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    // Get category with all related data
    const categoryData = await Category.aggregate([
      { $match: { _id: new mongoose.Types.ObjectId(id) } },
      {
        $lookup: {
          from: 'categories',
          localField: 'parentId',
          foreignField: '_id',
          as: 'parent',
          pipeline: [{ $project: { name: 1, type: 1, icon: 1 } }]
        }
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: 'parentId',
          as: 'children',
          pipeline: [
            { $project: { name: 1, type: 1, isActive: 1, order: 1 } },
            { $sort: { order: 1, name: 1 } }
          ]
        }
      },
      {
        $lookup: {
          from: 'categories',
          localField: 'relatedTo.categoryId',
          foreignField: '_id',
          as: 'relatedCategories',
          pipeline: [{ $project: { name: 1, type: 1 } }]
        }
      },
      {
        $addFields: {
          parentInfo: { $arrayElemAt: ['$parent', 0] },
          childrenCount: { $size: '$children' },
          activeChildrenCount: {
            $size: {
              $filter: {
                input: '$children',
                cond: { $eq: ['$$this.isActive', true] }
              }
            }
          },
          relatedCategoriesInfo: '$relatedCategories'
        }
      },
      {
        $project: {
          parent: 0,
          relatedCategories: 0
        }
      }
    ]);

    if (!categoryData.length) {
      return NextResponse.json(
        { success: false, message: 'Category not found' },
        { status: 404 }
      );
    }

    const category = categoryData[0];

    // Get usage statistics (can be extended based on your needs)
    // const { Quiz } = await import('../../../../../models/index.js');
    // const quizCount = await Quiz.countDocuments({ categoryId: id });
    // category.usageStats = { quizCount };

    return NextResponse.json({
      success: true,
      data: category
    });

  } catch (error) {
    console.error('Get category details error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch category details' },
      { status: 500 }
    );
  }
} 