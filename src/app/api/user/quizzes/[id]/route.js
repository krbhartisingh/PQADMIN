import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { Quiz, Question, QuizAttempt, User, Wallet, Transaction } from '../../../../../models/index.js';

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

// GET quiz details
export async function GET(request, { params }) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    const { id: quizId } = params;

    await connectDB();

    // Find quiz
    const quiz = await Quiz.findById(quizId)
      .populate('categories.exam', 'name')
      .populate('categories.board', 'name')
      .populate('categories.subject', 'name')
      .populate('categories.topic', 'name')
      .populate('createdBy', 'name')
      .lean();

    if (!quiz) {
      return NextResponse.json(
        { success: false, message: 'Quiz not found' },
        { status: 404 }
      );
    }

    // Check if quiz is published and active
    if (!quiz.isActive || quiz.status !== 'published') {
      return NextResponse.json(
        { success: false, message: 'Quiz is not available' },
        { status: 403 }
      );
    }

    // Get question count
    const questionCount = await Question.countDocuments({ 
      quizId: quiz._id, 
      isActive: true 
    });

    // Get user's attempts for this quiz
    const userAttempts = await QuizAttempt.find({ 
      userId: user._id, 
      quizId: quiz._id 
    }).sort({ createdAt: -1 }).lean();

    // Calculate user stats for this quiz
    const attemptCount = userAttempts.length;
    const completedAttempts = userAttempts.filter(a => a.status === 'completed');
    const bestScore = completedAttempts.length > 0 ? Math.max(...completedAttempts.map(a => a.finalScore || 0)) : null;
    const averageScore = completedAttempts.length > 0 ? completedAttempts.reduce((sum, a) => sum + (a.finalScore || 0), 0) / completedAttempts.length : null;
    const lastAttempt = userAttempts[0] || null;

    // Check if user can attempt this quiz
    const canAttempt = quiz.settings.maxAttempts === 0 || attemptCount < quiz.settings.maxAttempts;
    
    // Check if there's an ongoing attempt
    const ongoingAttempt = userAttempts.find(a => a.status === 'in_progress');

    // Prepare quiz details
    const quizDetails = {
      id: quiz._id,
      title: quiz.title,
      description: quiz.description,
      type: quiz.type,
      difficulty: quiz.difficulty,
      categories: quiz.categories,
      settings: quiz.settings,
      pricing: quiz.pricing,
      questionCount,
      estimatedTime: quiz.settings?.timeLimit || questionCount * 2,
      thumbnailUrl: quiz.thumbnailUrl,
      tags: quiz.tags,
      instructions: quiz.instructions || 'Answer all questions to the best of your ability.',
      createdBy: quiz.createdBy,
      createdAt: quiz.createdAt,
      
      // User-specific data
      userStats: {
        attemptCount,
        bestScore,
        averageScore,
        lastAttemptDate: lastAttempt?.createdAt,
        lastAttemptStatus: lastAttempt?.status,
        canAttempt,
        hasOngoingAttempt: !!ongoingAttempt,
        ongoingAttemptId: ongoingAttempt?._id
      }
    };

    return NextResponse.json({
      success: true,
      data: { quiz: quizDetails },
      message: 'Quiz details retrieved successfully'
    });

  } catch (error) {
    console.error('Get quiz details error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch quiz details' },
      { status: 500 }
    );
  }
}

// POST start quiz attempt
export async function POST(request, { params }) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    const { id: quizId } = params;

    await connectDB();

    // Find quiz
    const quiz = await Quiz.findById(quizId);

    if (!quiz) {
      return NextResponse.json(
        { success: false, message: 'Quiz not found' },
        { status: 404 }
      );
    }

    // Check if quiz is available
    if (!quiz.isActive || quiz.status !== 'published') {
      return NextResponse.json(
        { success: false, message: 'Quiz is not available' },
        { status: 403 }
      );
    }

    // Check for existing ongoing attempt
    const existingAttempt = await QuizAttempt.findOne({
      userId: user._id,
      quizId: quiz._id,
      status: 'in_progress'
    });

    if (existingAttempt) {
      return NextResponse.json({
        success: true,
        data: { attemptId: existingAttempt._id },
        message: 'Resumed existing quiz attempt'
      });
    }

    // Check attempt limits
    const attemptCount = await QuizAttempt.countDocuments({
      userId: user._id,
      quizId: quiz._id
    });

    if (quiz.settings.maxAttempts > 0 && attemptCount >= quiz.settings.maxAttempts) {
      return NextResponse.json(
        { success: false, message: 'Maximum attempts reached for this quiz' },
        { status: 403 }
      );
    }

    // Handle payment for paid quizzes
    if (quiz.pricing.type === 'paid') {
      const wallet = await Wallet.findOne({ userId: user._id });
      
      if (!wallet) {
        return NextResponse.json(
          { success: false, message: 'Wallet not found' },
          { status: 400 }
        );
      }

      const requiredCoins = quiz.pricing.coins || 0;
      const requiredCredits = quiz.pricing.credits || 0;

      if (wallet.coins < requiredCoins || wallet.credits < requiredCredits) {
        return NextResponse.json(
          { success: false, message: 'Insufficient coins or credits' },
          { status: 402 }
        );
      }

      // Deduct payment
      await Wallet.findByIdAndUpdate(wallet._id, {
        $inc: {
          coins: -requiredCoins,
          credits: -requiredCredits,
          'totalSpent.coins': requiredCoins,
          'totalSpent.credits': requiredCredits
        }
      });

      // Create transaction record
      await Transaction.create({
        userId: user._id,
        type: 'quiz_enrollment',
        direction: 'debit',
        amount: {
          coins: requiredCoins,
          credits: requiredCredits,
          quizCredits: 0
        },
        description: `Quiz enrollment: ${quiz.title}`,
        relatedTo: { quizId: quiz._id },
        status: 'completed'
      });
    }

    // Get quiz questions
    const questions = await Question.find({ 
      quizId: quiz._id, 
      isActive: true 
    }).sort({ order: 1 }).lean();

    // Create quiz attempt
    const attemptData = {
      userId: user._id,
      quizId: quiz._id,
      status: 'in_progress',
      startedAt: new Date(),
      timeLimit: quiz.settings.timeLimit,
      questions: questions.map(q => ({
        questionId: q._id,
        selectedAnswer: null,
        isCorrect: null,
        timeSpent: 0,
        skipped: false
      })),
      settings: {
        shuffleQuestions: quiz.settings.shuffleQuestions || false,
        shuffleOptions: quiz.settings.shuffleOptions || false,
        showResults: quiz.settings.showResults || true,
        allowReview: quiz.settings.allowReview || false
      }
    };

    const attempt = new QuizAttempt(attemptData);
    await attempt.save();

    // Update user stats
    await User.findByIdAndUpdate(user._id, {
      $inc: { 'stats.totalQuizzes': 1 },
      'stats.lastActive': new Date()
    });

    return NextResponse.json({
      success: true,
      data: { 
        attemptId: attempt._id,
        timeLimit: attempt.timeLimit,
        questionCount: questions.length
      },
      message: 'Quiz started successfully'
    });

  } catch (error) {
    console.error('Start quiz error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to start quiz' },
      { status: 500 }
    );
  }
} 