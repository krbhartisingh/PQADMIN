import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/mongodb.js';
import { Quiz, Question, QuizAttempt, Category, User } from '../../../../models/index.js';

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
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 20;
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const difficulty = searchParams.get('difficulty') || '';
    const type = searchParams.get('type') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    await connectDB();

    // Build match conditions - only show published, active quizzes
    const matchConditions = {
      isActive: true,
      status: 'published'
    };

    // Add search filter
    if (search) {
      matchConditions.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // Add category filter
    if (category) {
      matchConditions['categories.exam'] = category;
    }

    // Add difficulty filter
    if (difficulty) {
      matchConditions.difficulty = difficulty;
    }

    // Add type filter
    if (type) {
      matchConditions.type = type;
    }

    // Get total count
    const totalCount = await Quiz.countDocuments(matchConditions);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObject = {};
    sortObject[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Fetch quizzes with populated data
    const quizzes = await Quiz.find(matchConditions)
      .populate('categories.exam', 'name')
      .populate('categories.board', 'name')
      .populate('categories.subject', 'name')
      .populate('categories.topic', 'name')
      .populate('createdBy', 'name')
      .sort(sortObject)
      .skip(skip)
      .limit(limit)
      .lean();

    // Get question counts and user attempts for each quiz
    const quizIds = quizzes.map(quiz => quiz._id);
    
    const [questionCounts, userAttempts] = await Promise.all([
      Question.aggregate([
        { $match: { quizId: { $in: quizIds }, isActive: true } },
        { $group: { _id: '$quizId', count: { $sum: 1 } } }
      ]),
      QuizAttempt.find({ 
        userId: user._id, 
        quizId: { $in: quizIds } 
      }).select('quizId status finalScore createdAt').lean()
    ]);

    // Create lookup maps
    const questionCountMap = {};
    questionCounts.forEach(item => {
      questionCountMap[item._id] = item.count;
    });

    const userAttemptMap = {};
    userAttempts.forEach(attempt => {
      if (!userAttemptMap[attempt.quizId]) {
        userAttemptMap[attempt.quizId] = [];
      }
      userAttemptMap[attempt.quizId].push(attempt);
    });

    // Enhance quizzes with additional data
    const enhancedQuizzes = quizzes.map(quiz => {
      const questionCount = questionCountMap[quiz._id] || 0;
      const attempts = userAttemptMap[quiz._id] || [];
      const bestScore = attempts.length > 0 ? Math.max(...attempts.map(a => a.finalScore || 0)) : null;
      const lastAttempt = attempts.length > 0 ? attempts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0] : null;

      return {
        id: quiz._id,
        title: quiz.title,
        description: quiz.description,
        type: quiz.type,
        difficulty: quiz.difficulty,
        categories: quiz.categories,
        settings: quiz.settings,
        pricing: quiz.pricing,
        questionCount,
        estimatedTime: quiz.settings?.timeLimit || questionCount * 2, // 2 minutes per question if no time limit
        thumbnailUrl: quiz.thumbnailUrl,
        tags: quiz.tags,
        isAttempted: attempts.length > 0,
        attemptCount: attempts.length,
        bestScore,
        lastAttemptDate: lastAttempt?.createdAt,
        lastAttemptStatus: lastAttempt?.status,
        createdBy: quiz.createdBy,
        createdAt: quiz.createdAt
      };
    });

    // Get summary statistics
    const [summaryResult] = await Quiz.aggregate([
      { $match: { isActive: true, status: 'published' } },
      {
        $group: {
          _id: null,
          totalQuizzes: { $sum: 1 },
          freeQuizzes: {
            $sum: { $cond: [{ $eq: ['$pricing.type', 'free'] }, 1, 0] }
          },
          premiumQuizzes: {
            $sum: { $cond: [{ $eq: ['$pricing.type', 'paid'] }, 1, 0] }
          },
          avgQuestions: { $avg: '$questionCount' }
        }
      }
    ]);

    const summary = summaryResult || {
      totalQuizzes: 0,
      freeQuizzes: 0,
      premiumQuizzes: 0,
      avgQuestions: 0
    };

    return NextResponse.json({
      success: true,
      data: {
        quizzes: enhancedQuizzes,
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
    console.error('Get quizzes error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch quizzes' },
      { status: 500 }
    );
  }
} 