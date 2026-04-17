import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { connectDB } from '../../../../lib/mongodb.js';
import { Quiz, Question, Category } from '../../../../models/index.js';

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
    const type = searchParams.get('type') || 'all';
    const status = searchParams.get('status') || 'all';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    await connectDB();

    // Build match conditions
    const matchConditions = {};

    // Search filter
    if (search) {
      matchConditions.title = { $regex: search, $options: 'i' };
    }

    // Type filter
    if (type !== 'all') {
      matchConditions.type = type;
    }

    // Status filter
    if (status !== 'all') {
      if (status === 'active') {
        matchConditions.status = 'active';
        matchConditions.isActive = true;
      } else if (status === 'inactive') {
        matchConditions.$or = [
          { status: 'inactive' },
          { isActive: false }
        ];
      } else {
        matchConditions.status = status;
      }
    }

    // Build sort object
    const sortObject = {};
    sortObject[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Get total count
    const totalCount = await Quiz.countDocuments(matchConditions);
    const totalPages = Math.ceil(totalCount / limit);
    const skip = (page - 1) * limit;

    // Fetch quizzes with population
    const quizzes = await Quiz.find(matchConditions)
      .populate('categories.exam', 'name type')
      .populate('categories.board', 'name type')
      .populate('categories.subject', 'name type')
      .populate('categories.topic', 'name type')
      .populate('categories.language', 'name type')
      .populate('categories.timer', 'name duration')
      .populate('createdBy', 'name phone')
      .sort(sortObject)
      .skip(skip)
      .limit(limit)
      .lean();

    // Add question counts
    const quizzesWithCounts = await Promise.all(
      quizzes.map(async (quiz) => {
        const questionCount = await Question.countDocuments({ quizId: quiz._id });
        const activeQuestionCount = await Question.countDocuments({ 
          quizId: quiz._id, 
          isActive: true 
        });

        return {
          ...quiz,
          questionCount,
          activeQuestionCount
        };
      })
    );

    // Get summary statistics
    const [summaryResult] = await Quiz.aggregate([
      {
        $group: {
          _id: null,
          totalQuizzes: { $sum: 1 },
          activeQuizzes: {
            $sum: {
              $cond: [{ $and: [{ $eq: ['$status', 'active'] }, { $eq: ['$isActive', true] }] }, 1, 0]
            }
          },
          draftQuizzes: {
            $sum: {
              $cond: [{ $eq: ['$status', 'draft'] }, 1, 0]
            }
          },
          avgQuestions: { $avg: '$settings.totalQuestions' },
          avgTimeLimit: { $avg: '$settings.timeLimit' }
        }
      }
    ]);

    const summary = summaryResult || {
      totalQuizzes: 0,
      activeQuizzes: 0,
      draftQuizzes: 0,
      avgQuestions: 0,
      avgTimeLimit: 0
    };

    // Get type counts
    const typeCounts = await Quiz.aggregate([
      {
        $group: {
          _id: '$type',
          total: { $sum: 1 },
          active: {
            $sum: {
              $cond: [{ $and: [{ $eq: ['$status', 'active'] }, { $eq: ['$isActive', true] }] }, 1, 0]
            }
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
        quizzes: quizzesWithCounts,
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
    console.error('Quizzes API error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch quizzes' },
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
      title,
      type,
      source,
      categories,
      settings,
      pricing
    } = await request.json();

    if (!title || !type || !categories || !settings) {
      return NextResponse.json(
        { success: false, message: 'Title, type, categories, and settings are required' },
        { status: 400 }
      );
    }

    // Validate type
    const validTypes = ['ai_generated', 'custom_admin', 'custom_user'];
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { success: false, message: 'Invalid quiz type' },
        { status: 400 }
      );
    }

    await connectDB();

    // Validate category references exist (skip "none" values)
    const categoryValidations = await Promise.all([
      categories.exam && categories.exam !== 'none' ? Category.findById(categories.exam) : Promise.resolve(null),
      categories.board && categories.board !== 'none' ? Category.findById(categories.board) : Promise.resolve(null),
      categories.subject && categories.subject !== 'none' ? Category.findById(categories.subject) : Promise.resolve(null),
      categories.topic && categories.topic !== 'none' ? Category.findById(categories.topic) : Promise.resolve(null),
      categories.language && categories.language !== 'none' ? Category.findById(categories.language) : Promise.resolve(null),
      categories.timer && categories.timer !== 'none' ? Category.findById(categories.timer) : Promise.resolve(null)
    ]);

    if (categories.exam && categories.exam !== 'none' && !categoryValidations[0]) {
      return NextResponse.json(
        { success: false, message: 'Exam category not found' },
        { status: 400 }
      );
    }

    if (categories.subject && categories.subject !== 'none' && !categoryValidations[2]) {
      return NextResponse.json(
        { success: false, message: 'Subject category not found' },
        { status: 400 }
      );
    }

    // Create quiz
    const quizData = {
      title: title.trim(),
      type,
      source: source || { type: 'admin_created' },
      categories: {
        exam: categories.exam && categories.exam !== 'none' ? categories.exam : null,
        board: categories.board && categories.board !== 'none' ? categories.board : null,
        subject: categories.subject && categories.subject !== 'none' ? categories.subject : null,
        topic: categories.topic && categories.topic !== 'none' ? categories.topic : null,
        language: categories.language && categories.language !== 'none' ? categories.language : null,
        timer: categories.timer && categories.timer !== 'none' ? categories.timer : null
      },
      settings: {
        totalQuestions: settings.totalQuestions || 10,
        timeLimit: settings.timeLimit || 30,
        difficulty: settings.difficulty || 'medium',
        passingScore: settings.passingScore || 60
      },
      pricing: pricing || {
        enrollmentPrice: 0,
        prizeAmount: 0,
        currency: 'INR'
      },
      createdBy: session.user.id,
      status: 'draft',
      isActive: true
    };

    const newQuiz = new Quiz(quizData);
    await newQuiz.save();

    // Populate for response
    await newQuiz.populate([
      { path: 'categories.exam', select: 'name type' },
      { path: 'categories.board', select: 'name type' },
      { path: 'categories.subject', select: 'name type' },
      { path: 'categories.topic', select: 'name type' },
      { path: 'categories.language', select: 'name type' },
      { path: 'categories.timer', select: 'name duration' },
      { path: 'createdBy', select: 'name phone' }
    ]);

    return NextResponse.json({
      success: true,
      data: newQuiz,
      message: 'Quiz created successfully'
    });

  } catch (error) {
    console.error('Create quiz error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create quiz' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { quizId, action, data } = await request.json();

    if (!quizId || !action) {
      return NextResponse.json(
        { success: false, message: 'Quiz ID and action are required' },
        { status: 400 }
      );
    }

    await connectDB();

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return NextResponse.json(
        { success: false, message: 'Quiz not found' },
        { status: 404 }
      );
    }

    let updateResult;

    switch (action) {
      case 'toggle-status':
        updateResult = await Quiz.findByIdAndUpdate(
          quizId,
          { isActive: !quiz.isActive },
          { new: true }
        ).populate([
          { path: 'categories.exam', select: 'name type' },
          { path: 'categories.board', select: 'name type' },
          { path: 'categories.subject', select: 'name type' },
          { path: 'categories.topic', select: 'name type' },
          { path: 'categories.language', select: 'name type' },
          { path: 'categories.timer', select: 'name duration' },
          { path: 'createdBy', select: 'name phone' }
        ]);
        break;

      case 'change-status':
        if (!data.status) {
          return NextResponse.json(
            { success: false, message: 'Status is required' },
            { status: 400 }
          );
        }
        updateResult = await Quiz.findByIdAndUpdate(
          quizId,
          { status: data.status },
          { new: true }
        ).populate([
          { path: 'categories.exam', select: 'name type' },
          { path: 'categories.board', select: 'name type' },
          { path: 'categories.subject', select: 'name type' },
          { path: 'categories.topic', select: 'name type' },
          { path: 'categories.language', select: 'name type' },
          { path: 'categories.timer', select: 'name duration' },
          { path: 'createdBy', select: 'name phone' }
        ]);
        break;

      case 'update-details':
        const allowedFields = ['title', 'categories', 'settings', 'pricing'];
        const updateData = {};
        
        allowedFields.forEach(field => {
          if (data[field] !== undefined) {
            updateData[field] = data[field];
          }
        });

        updateResult = await Quiz.findByIdAndUpdate(
          quizId,
          updateData,
          { new: true }
        ).populate([
          { path: 'categories.exam', select: 'name type' },
          { path: 'categories.board', select: 'name type' },
          { path: 'categories.subject', select: 'name type' },
          { path: 'categories.topic', select: 'name type' },
          { path: 'categories.language', select: 'name type' },
          { path: 'categories.timer', select: 'name duration' },
          { path: 'createdBy', select: 'name phone' }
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
      message: `Quiz ${action} completed successfully`
    });

  } catch (error) {
    console.error('Update quiz error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update quiz' },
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
    const quizId = searchParams.get('id');

    if (!quizId) {
      return NextResponse.json(
        { success: false, message: 'Quiz ID is required' },
        { status: 400 }
      );
    }

    await connectDB();

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return NextResponse.json(
        { success: false, message: 'Quiz not found' },
        { status: 404 }
      );
    }

    // Check if quiz has questions
    const questionCount = await Question.countDocuments({ quizId });
    if (questionCount > 0) {
      return NextResponse.json(
        { success: false, message: 'Cannot delete quiz that has questions. Delete questions first.' },
        { status: 400 }
      );
    }

    // Delete the quiz
    await Quiz.findByIdAndDelete(quizId);

    return NextResponse.json({
      success: true,
      message: 'Quiz deleted successfully'
    });

  } catch (error) {
    console.error('Delete quiz error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete quiz' },
      { status: 500 }
    );
  }
} 