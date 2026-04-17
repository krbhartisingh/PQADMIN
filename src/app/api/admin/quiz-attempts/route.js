import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { connectDB } from '../../../../lib/mongodb.js';
import { QuizAttempt, Quiz, User } from '../../../../models/index.js';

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
    const limit = parseInt(searchParams.get('limit')) || 20;
    const search = searchParams.get('search') || '';
    const quizId = searchParams.get('quizId') || '';
    const userId = searchParams.get('userId') || '';
    const status = searchParams.get('status') || 'all';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    await connectDB();

    // Build match conditions
    const matchConditions = {};

    // Quiz filter
    if (quizId) {
      matchConditions.quizId = quizId;
    }

    // User filter
    if (userId) {
      matchConditions.userId = userId;
    }

    // Status filter
    if (status !== 'all') {
      matchConditions.status = status;
    }

    // Build sort object
    const sortObject = {};
    sortObject[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Get total count
    const totalCount = await QuizAttempt.countDocuments(matchConditions);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Fetch quiz attempts with population
    let query = QuizAttempt.find(matchConditions)
      .populate('quizId', 'title type settings')
      .populate('userId', 'name phone email')
      .sort(sortObject)
      .skip(skip)
      .limit(limit);

    // Add search after population if needed
    const attempts = await query.lean();

    // Filter by search after population
    let filteredAttempts = attempts;
    if (search) {
      filteredAttempts = attempts.filter(attempt => 
        attempt.quizId?.title?.toLowerCase().includes(search.toLowerCase()) ||
        attempt.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
        attempt.userId?.phone?.includes(search)
      );
    }

    // Get summary statistics
    const [summaryResult] = await QuizAttempt.aggregate([
      {
        $group: {
          _id: null,
          totalAttempts: { $sum: 1 },
          completedAttempts: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          avgScore: { $avg: '$score' },
          avgTimeSpent: { $avg: '$timeSpent' }
        }
      }
    ]);

    const summary = summaryResult || {
      totalAttempts: 0,
      completedAttempts: 0,
      avgScore: 0,
      avgTimeSpent: 0
    };

    // Get status counts
    const statusCounts = await QuizAttempt.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    summary.statusCounts = statusCounts.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    // Get today's attempts
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayAttempts = await QuizAttempt.countDocuments({
      createdAt: { $gte: today, $lt: tomorrow }
    });

    summary.todayAttempts = todayAttempts;

    return NextResponse.json({
      success: true,
      data: {
        attempts: filteredAttempts,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount: search ? filteredAttempts.length : totalCount,
          hasNext: page < totalPages,
          hasPrev: page > 1,
          limit
        },
        summary
      }
    });

  } catch (error) {
    console.error('Quiz attempts API error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch quiz attempts' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const session = await getServerSession();
    const {
      quizId,
      userId,
      answers,
      score,
      timeSpent,
      status
    } = await request.json();

    if (!quizId || !userId) {
      return NextResponse.json(
        { success: false, message: 'Quiz ID and User ID are required' },
        { status: 400 }
      );
    }

    await connectDB();

    // Validate quiz exists
    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return NextResponse.json(
        { success: false, message: 'Quiz not found' },
        { status: 404 }
      );
    }

    // Validate user exists
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    // Create quiz attempt
    const attemptData = {
      quizId,
      userId,
      answers: answers || [],
      score: score || 0,
      timeSpent: timeSpent || 0,
      status: status || 'in_progress',
      startedAt: new Date(),
      completedAt: status === 'completed' ? new Date() : null
    };

    const newAttempt = new QuizAttempt(attemptData);
    await newAttempt.save();

    // Populate for response
    await newAttempt.populate([
      { path: 'quizId', select: 'title type settings' },
      { path: 'userId', select: 'name phone email' }
    ]);

    return NextResponse.json({
      success: true,
      data: newAttempt,
      message: 'Quiz attempt created successfully'
    });

  } catch (error) {
    console.error('Create quiz attempt error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create quiz attempt' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { attemptId, action, data } = await request.json();

    if (!attemptId || !action) {
      return NextResponse.json(
        { success: false, message: 'Attempt ID and action are required' },
        { status: 400 }
      );
    }

    await connectDB();

    const attempt = await QuizAttempt.findById(attemptId);
    if (!attempt) {
      return NextResponse.json(
        { success: false, message: 'Quiz attempt not found' },
        { status: 404 }
      );
    }

    let updateResult;

    switch (action) {
      case 'update-score':
        if (data.score === undefined) {
          return NextResponse.json(
            { success: false, message: 'Score is required' },
            { status: 400 }
          );
        }
        updateResult = await QuizAttempt.findByIdAndUpdate(
          attemptId,
          { 
            score: data.score,
            status: 'completed',
            completedAt: new Date()
          },
          { new: true }
        ).populate([
          { path: 'quizId', select: 'title type settings' },
          { path: 'userId', select: 'name phone email' }
        ]);
        break;

      case 'update-status':
        if (!data.status) {
          return NextResponse.json(
            { success: false, message: 'Status is required' },
            { status: 400 }
          );
        }
        const updateData = { status: data.status };
        if (data.status === 'completed' && !attempt.completedAt) {
          updateData.completedAt = new Date();
        }
        
        updateResult = await QuizAttempt.findByIdAndUpdate(
          attemptId,
          updateData,
          { new: true }
        ).populate([
          { path: 'quizId', select: 'title type settings' },
          { path: 'userId', select: 'name phone email' }
        ]);
        break;

      case 'update-answers':
        updateResult = await QuizAttempt.findByIdAndUpdate(
          attemptId,
          { 
            answers: data.answers || [],
            timeSpent: data.timeSpent || attempt.timeSpent
          },
          { new: true }
        ).populate([
          { path: 'quizId', select: 'title type settings' },
          { path: 'userId', select: 'name phone email' }
        ]);
        break;

      default:
        return NextResponse.json(
          { success: false, message: 'Invalid action' },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      data: updateResult,
      message: `Quiz attempt ${action} completed successfully`
    });

  } catch (error) {
    console.error('Update quiz attempt error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update quiz attempt' },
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
    const attemptId = searchParams.get('id');

    if (!attemptId) {
      return NextResponse.json(
        { success: false, message: 'Attempt ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    const attempt = await QuizAttempt.findById(attemptId);
    if (!attempt) {
      return NextResponse.json(
        { success: false, message: 'Quiz attempt not found' },
        { status: 404 }
      );
    }

    // Delete the quiz attempt
    await QuizAttempt.findByIdAndDelete(attemptId);

    return NextResponse.json({
      success: true,
      message: 'Quiz attempt deleted successfully'
    });

  } catch (error) {
    console.error('Delete quiz attempt error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete quiz attempt' },
      { status: 500 }
    );
  }
} 