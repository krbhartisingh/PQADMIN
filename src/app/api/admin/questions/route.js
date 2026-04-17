import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { connectDB } from '../../../../lib/mongodb.js';
import { Question, Quiz, Category } from '../../../../models/index.js';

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
    const difficulty = searchParams.get('difficulty') || 'all';
    const questionType = searchParams.get('questionType') || 'all';
    const isActive = searchParams.get('isActive') || 'all';
    const sortBy = searchParams.get('sortBy') || 'order';
    const sortOrder = searchParams.get('sortOrder') || 'asc';

    await connectDB();

    // Build match conditions
    const matchConditions = {};

    // Search filter
    if (search) {
      matchConditions.questionText = { $regex: search, $options: 'i' };
    }

    // Quiz filter
    if (quizId) {
      matchConditions.quizId = quizId;
    }

    // Difficulty filter
    if (difficulty !== 'all') {
      matchConditions.difficulty = difficulty;
    }

    // Question type filter
    if (questionType !== 'all') {
      matchConditions.questionType = questionType;
    }

    // Active status filter
    if (isActive !== 'all') {
      matchConditions.isActive = isActive === 'true';
    }

    // Build sort object
    const sortObject = {};
    sortObject[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Get total count
    const totalCount = await Question.countDocuments(matchConditions);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Fetch questions with population
    const questions = await Question.find(matchConditions)
      .populate('quizId', 'title type')
      .populate('userId', 'name phone')
      .populate('categories.exam', 'name type')
      .populate('categories.subject', 'name type')
      .populate('categories.topic', 'name type')
      .sort(sortObject)
      .skip(skip)
      .limit(limit)
      .lean();

    // Get summary statistics
    const [summaryResult] = await Question.aggregate([
      {
        $group: {
          _id: null,
          totalQuestions: { $sum: 1 },
          activeQuestions: {
            $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
          },
          avgPoints: { $avg: '$points' },
          avgTimeToSolve: { $avg: '$timeToSolve' }
        }
      }
    ]);

    const summary = summaryResult || {
      totalQuestions: 0,
      activeQuestions: 0,
      avgPoints: 0,
      avgTimeToSolve: 0
    };

    // Get difficulty counts
    const difficultyCounts = await Question.aggregate([
      {
        $group: {
          _id: '$difficulty',
          total: { $sum: 1 },
          active: {
            $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
          }
        }
      }
    ]);

    summary.difficultyCounts = difficultyCounts.reduce((acc, item) => {
      acc[item._id] = item;
      return acc;
    }, {});

    // Get question type counts
    const typeCounts = await Question.aggregate([
      {
        $group: {
          _id: '$questionType',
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
        questions,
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
    console.error('Questions API error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch questions' },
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
      questionText,
      questionType,
      options,
      correctAnswer,
      categories,
      difficulty,
      points,
      timeToSolve,
      order
    } = await request.json();

    if (!quizId || !questionText || !questionType) {
      return NextResponse.json(
        { success: false, message: 'Quiz ID, question text, and question type are required' },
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

    // Validate MCQ has options and correct answers
    if (questionType === 'mcq') {
      if (!options || options.length < 2) {
        return NextResponse.json(
          { success: false, message: 'MCQ questions must have at least 2 options' },
          { status: 400 }
        );
      }
      
      const hasCorrectAnswer = options.some(option => option.isCorrect);
      if (!hasCorrectAnswer) {
        return NextResponse.json(
          { success: false, message: 'MCQ questions must have at least one correct answer' },
          { status: 400 }
        );
      }
    }

    // Get the next order number if not provided
    let questionOrder = order;
    if (!questionOrder) {
      const lastQuestion = await Question.findOne({ quizId })
        .sort({ order: -1 })
        .select('order');
      questionOrder = (lastQuestion?.order || 0) + 1;
    }

    // Create question
    const questionData = {
      quizId,
      userId: session.user.id,
      questionText: questionText.trim(),
      questionType,
      options: questionType === 'mcq' ? options : [],
      correctAnswer: correctAnswer || {},
      categories: categories || {},
      difficulty: difficulty || 'medium',
      points: points || 1,
      timeToSolve: timeToSolve || 60,
      order: questionOrder,
      isActive: true
    };

    const newQuestion = new Question(questionData);
    await newQuestion.save();

    // Populate for response
    await newQuestion.populate([
      { path: 'quizId', select: 'title type' },
      { path: 'userId', select: 'name phone' },
      { path: 'categories.exam', select: 'name type' },
      { path: 'categories.subject', select: 'name type' },
      { path: 'categories.topic', select: 'name type' }
    ]);

    return NextResponse.json({
      success: true,
      data: newQuestion,
      message: 'Question created successfully'
    });

  } catch (error) {
    console.error('Create question error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create question' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { questionId, action, data } = await request.json();

    if (!questionId || !action) {
      return NextResponse.json(
        { success: false, message: 'Question ID and action are required' },
        { status: 400 }
      );
    }

    await connectDB();

    const question = await Question.findById(questionId);
    if (!question) {
      return NextResponse.json(
        { success: false, message: 'Question not found' },
        { status: 404 }
      );
    }

    let updateResult;

    switch (action) {
      case 'toggle-status':
        updateResult = await Question.findByIdAndUpdate(
          questionId,
          { isActive: !question.isActive },
          { new: true }
        ).populate([
          { path: 'quizId', select: 'title type' },
          { path: 'userId', select: 'name phone' },
          { path: 'categories.exam', select: 'name type' },
          { path: 'categories.subject', select: 'name type' },
          { path: 'categories.topic', select: 'name type' }
        ]);
        break;

      case 'update-details':
        const allowedFields = [
          'questionText', 'questionType', 'options', 'correctAnswer',
          'categories', 'difficulty', 'points', 'timeToSolve', 'order'
        ];
        const updateData = {};
        
        allowedFields.forEach(field => {
          if (data[field] !== undefined) {
            updateData[field] = data[field];
          }
        });

        // Validate MCQ options if updating
        if (data.questionType === 'mcq' && data.options) {
          if (data.options.length < 2) {
            return NextResponse.json(
              { success: false, message: 'MCQ questions must have at least 2 options' },
              { status: 400 }
            );
          }
          
          const hasCorrectAnswer = data.options.some(option => option.isCorrect);
          if (!hasCorrectAnswer) {
            return NextResponse.json(
              { success: false, message: 'MCQ questions must have at least one correct answer' },
              { status: 400 }
            );
          }
        }

        updateResult = await Question.findByIdAndUpdate(
          questionId,
          updateData,
          { new: true }
        ).populate([
          { path: 'quizId', select: 'title type' },
          { path: 'userId', select: 'name phone' },
          { path: 'categories.exam', select: 'name type' },
          { path: 'categories.subject', select: 'name type' },
          { path: 'categories.topic', select: 'name type' }
        ]);
        break;

      case 'reorder':
        if (!data.newOrder) {
          return NextResponse.json(
            { success: false, message: 'New order is required' },
            { status: 400 }
          );
        }

        updateResult = await Question.findByIdAndUpdate(
          questionId,
          { order: data.newOrder },
          { new: true }
        ).populate([
          { path: 'quizId', select: 'title type' },
          { path: 'userId', select: 'name phone' },
          { path: 'categories.exam', select: 'name type' },
          { path: 'categories.subject', select: 'name type' },
          { path: 'categories.topic', select: 'name type' }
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
      message: `Question ${action} completed successfully`
    });

  } catch (error) {
    console.error('Update question error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update question' },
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
    const questionId = searchParams.get('id');

    if (!questionId) {
      return NextResponse.json(
        { success: false, message: 'Question ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    const question = await Question.findById(questionId);
    if (!question) {
      return NextResponse.json(
        { success: false, message: 'Question not found' },
        { status: 404 }
      );
    }

    // Delete the question
    await Question.findByIdAndDelete(questionId);

    return NextResponse.json({
      success: true,
      message: 'Question deleted successfully'
    });

  } catch (error) {
    console.error('Delete question error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete question' },
      { status: 500 }
    );
  }
} 