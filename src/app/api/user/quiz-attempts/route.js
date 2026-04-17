import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/mongodb.js';
import { QuizAttempt, Quiz, User } from '../../../../models/index.js';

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
    const status = searchParams.get('status') || 'all';
    const quizId = searchParams.get('quizId') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    await connectDB();

    // Build match conditions
    const matchConditions = {
      userId: user._id
    };

    // Add status filter
    if (status !== 'all') {
      matchConditions.status = status;
    }

    // Add quiz filter
    if (quizId) {
      matchConditions.quizId = quizId;
    }

    // Get total count
    const totalCount = await QuizAttempt.countDocuments(matchConditions);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObject = {};
    sortObject[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Fetch attempts with populated data
    const attempts = await QuizAttempt.find(matchConditions)
      .populate('quizId', 'title type difficulty categories thumbnailUrl')
      .sort(sortObject)
      .skip(skip)
      .limit(limit)
      .lean();

    // Enhance attempts with additional data
    const enhancedAttempts = attempts.map(attempt => ({
      id: attempt._id,
      quiz: {
        id: attempt.quizId._id,
        title: attempt.quizId.title,
        type: attempt.quizId.type,
        difficulty: attempt.quizId.difficulty,
        categories: attempt.quizId.categories,
        thumbnailUrl: attempt.quizId.thumbnailUrl
      },
      status: attempt.status,
      startedAt: attempt.startedAt,
      completedAt: attempt.completedAt,
      finalScore: attempt.finalScore,
      totalQuestions: attempt.questions?.length || 0,
      correctAnswers: attempt.questions?.filter(q => q.isCorrect === true).length || 0,
      timeSpent: attempt.timeSpent,
      timeLimit: attempt.timeLimit,
      progress: attempt.progress || 0,
      createdAt: attempt.createdAt
    }));

    // Get summary statistics
    const [summaryResult] = await QuizAttempt.aggregate([
      { $match: { userId: user._id } },
      {
        $group: {
          _id: null,
          totalAttempts: { $sum: 1 },
          completedAttempts: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          inProgressAttempts: {
            $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] }
          },
          averageScore: {
            $avg: { $cond: [{ $eq: ['$status', 'completed'] }, '$finalScore', null] }
          },
          bestScore: {
            $max: { $cond: [{ $eq: ['$status', 'completed'] }, '$finalScore', 0] }
          },
          totalTimeSpent: { $sum: '$timeSpent' }
        }
      }
    ]);

    const summary = summaryResult || {
      totalAttempts: 0,
      completedAttempts: 0,
      inProgressAttempts: 0,
      averageScore: 0,
      bestScore: 0,
      totalTimeSpent: 0
    };

    return NextResponse.json({
      success: true,
      data: {
        attempts: enhancedAttempts,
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
    console.error('Get quiz attempts error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch quiz attempts' },
      { status: 500 }
    );
  }
} 