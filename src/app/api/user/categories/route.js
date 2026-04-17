import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/mongodb.js';
import { Category, Quiz, User } from '../../../../models/index.js';

// Helper function to get user from request
async function getUserFromRequest(request) {
  const userId = request.headers.get('x-user-id');
  
  if (!userId) {
    return null;
  }

  await connectDB();
  const user = await User.findById(userId).select('-password');
  return user;
}

export async function GET(request) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'all';
    const search = searchParams.get('search') || '';
    const includeStats = searchParams.get('includeStats') === 'true';

    await connectDB();

    // Build match conditions - only show active categories
    const matchConditions = {
      isActive: true
    };

    // Add type filter
    if (type !== 'all') {
      matchConditions.type = type;
    }

    // Add search filter
    if (search) {
      matchConditions.name = { $regex: search, $options: 'i' };
    }

    // Fetch categories
    const categories = await Category.find(matchConditions)
      .populate('boardIds', 'name type')
      .populate('subjectIds', 'name type') 
      .populate('topicIds', 'name type')
      .sort({ order: 1, name: 1 })
      .lean();

    // Group categories by type
    const groupedCategories = {
      exams: [],
      boards: [],
      subjects: [],
      topics: [],
      languages: [],
      timers: []
    };

    // Get quiz counts for each category if requested
    let quizCounts = {};
    if (includeStats) {
      const quizCountsResult = await Quiz.aggregate([
        { $match: { isActive: true, status: 'published' } },
        { $unwind: { path: '$categories', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: {
              exam: '$categories.exam',
              board: '$categories.board',
              subject: '$categories.subject',
              topic: '$categories.topic'
            },
            count: { $sum: 1 }
          }
        }
      ]);

      // Process quiz counts
      quizCountsResult.forEach(item => {
        if (item._id.exam) quizCounts[item._id.exam] = (quizCounts[item._id.exam] || 0) + item.count;
        if (item._id.board) quizCounts[item._id.board] = (quizCounts[item._id.board] || 0) + item.count;
        if (item._id.subject) quizCounts[item._id.subject] = (quizCounts[item._id.subject] || 0) + item.count;
        if (item._id.topic) quizCounts[item._id.topic] = (quizCounts[item._id.topic] || 0) + item.count;
      });
    }

    // Process and group categories
    categories.forEach(category => {
      const categoryData = {
        id: category._id,
        name: category.name,
        type: category.type,
        description: category.description,
        icon: category.icon,
        color: category.color,
        order: category.order,
        isActive: category.isActive
      };

      // Add quiz count if requested
      if (includeStats) {
        categoryData.quizCount = quizCounts[category._id] || 0;
      }

      // Add relationships
      if (category.boardIds && category.boardIds.length > 0) {
        categoryData.boards = category.boardIds.map(board => ({
          id: board._id,
          name: board.name,
          type: board.type
        }));
      }

      if (category.subjectIds && category.subjectIds.length > 0) {
        categoryData.subjects = category.subjectIds.map(subject => ({
          id: subject._id,
          name: subject.name,
          type: subject.type
        }));
      }

      if (category.topicIds && category.topicIds.length > 0) {
        categoryData.topics = category.topicIds.map(topic => ({
          id: topic._id,
          name: topic.name,
          type: topic.type
        }));
      }

      // Group by type
      switch (category.type) {
        case 'exam':
          groupedCategories.exams.push(categoryData);
          break;
        case 'board':
          groupedCategories.boards.push(categoryData);
          break;
        case 'subject':
          groupedCategories.subjects.push(categoryData);
          break;
        case 'topic':
          groupedCategories.topics.push(categoryData);
          break;
        case 'language':
          groupedCategories.languages.push(categoryData);
          break;
        case 'timer':
          groupedCategories.timers.push(categoryData);
          break;
        default:
          // Handle any other types
          if (!groupedCategories[category.type]) {
            groupedCategories[category.type] = [];
          }
          groupedCategories[category.type].push(categoryData);
      }
    });

    // Get summary statistics
    const summary = {
      totalCategories: categories.length,
      exams: groupedCategories.exams.length,
      boards: groupedCategories.boards.length,
      subjects: groupedCategories.subjects.length,
      topics: groupedCategories.topics.length,
      languages: groupedCategories.languages.length,
      timers: groupedCategories.timers.length
    };

    // If specific type requested, return only that type
    if (type !== 'all' && groupedCategories[type]) {
      return NextResponse.json({
        success: true,
        data: {
          categories: groupedCategories[type],
          type,
          summary: { [`${type}Count`]: groupedCategories[type].length }
        }
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        categories: groupedCategories,
        summary
      }
    });

  } catch (error) {
    console.error('Get categories error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
} 