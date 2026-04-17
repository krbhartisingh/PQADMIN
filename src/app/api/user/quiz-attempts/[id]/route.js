import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { QuizAttempt, Quiz, Question, User, Wallet, Transaction } from '../../../../../models/index.js';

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

// GET attempt details with questions
export async function GET(request, { params }) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    const { id: attemptId } = params;

    await connectDB();

    // Find attempt
    const attempt = await QuizAttempt.findById(attemptId)
      .populate('quizId', 'title type difficulty categories settings')
      .lean();

    if (!attempt) {
      return NextResponse.json(
        { success: false, message: 'Quiz attempt not found' },
        { status: 404 }
      );
    }

    // Verify ownership
    if (attempt.userId.toString() !== user._id.toString()) {
      return NextResponse.json(
        { success: false, message: 'Access denied' },
        { status: 403 }
      );
    }

    // Get questions with details
    const questionIds = attempt.questions.map(q => q.questionId);
    const questions = await Question.find({ 
      _id: { $in: questionIds }, 
      isActive: true 
    }).lean();

    // Create question lookup
    const questionMap = {};
    questions.forEach(q => {
      questionMap[q._id] = q;
    });

    // Prepare questions for response
    const questionsWithAnswers = attempt.questions.map((attemptQ, index) => {
      const question = questionMap[attemptQ.questionId];
      if (!question) return null;

      const responseQuestion = {
        id: question._id,
        questionText: question.questionText,
        questionType: question.questionType,
        options: question.options || [],
        difficulty: question.difficulty,
        points: question.points,
        timeToSolve: question.timeToSolve,
        order: question.order || index,
        
        // User's attempt data
        selectedAnswer: attemptQ.selectedAnswer,
        timeSpent: attemptQ.timeSpent,
        skipped: attemptQ.skipped
      };

      // Include correct answer and explanation only if quiz is completed or allows review
      if (attempt.status === 'completed' || attempt.settings?.allowReview) {
        responseQuestion.correctAnswer = question.correctAnswer;
        responseQuestion.explanation = question.explanation;
        responseQuestion.isCorrect = attemptQ.isCorrect;
      }

      return responseQuestion;
    }).filter(q => q !== null);

    // Calculate time remaining
    let timeRemaining = null;
    if (attempt.status === 'in_progress' && attempt.timeLimit) {
      const elapsedTime = Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000);
      timeRemaining = Math.max(0, (attempt.timeLimit * 60) - elapsedTime);
    }

    const attemptDetails = {
      id: attempt._id,
      quiz: {
        id: attempt.quizId._id,
        title: attempt.quizId.title,
        type: attempt.quizId.type,
        difficulty: attempt.quizId.difficulty,
        categories: attempt.quizId.categories,
        settings: attempt.quizId.settings
      },
      status: attempt.status,
      startedAt: attempt.startedAt,
      completedAt: attempt.completedAt,
      finalScore: attempt.finalScore,
      timeSpent: attempt.timeSpent,
      timeLimit: attempt.timeLimit,
      timeRemaining,
      progress: attempt.progress || 0,
      questions: questionsWithAnswers,
      settings: attempt.settings,
      createdAt: attempt.createdAt
    };

    return NextResponse.json({
      success: true,
      data: { attempt: attemptDetails },
      message: 'Attempt details retrieved successfully'
    });

  } catch (error) {
    console.error('Get attempt details error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch attempt details' },
      { status: 500 }
    );
  }
}

// PUT update attempt (submit answers or complete)
export async function PUT(request, { params }) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    const { id: attemptId } = params;
    const { action, answers, questionId, selectedAnswer, timeSpent } = await request.json();

    await connectDB();

    // Find attempt
    const attempt = await QuizAttempt.findById(attemptId);

    if (!attempt) {
      return NextResponse.json(
        { success: false, message: 'Quiz attempt not found' },
        { status: 404 }
      );
    }

    // Verify ownership
    if (attempt.userId.toString() !== user._id.toString()) {
      return NextResponse.json(
        { success: false, message: 'Access denied' },
        { status: 403 }
      );
    }

    // Check if attempt is still in progress
    if (attempt.status !== 'in_progress') {
      return NextResponse.json(
        { success: false, message: 'Quiz attempt is no longer active' },
        { status: 400 }
      );
    }

    // Check time limit
    if (attempt.timeLimit) {
      const elapsedTime = Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000);
      if (elapsedTime > (attempt.timeLimit * 60)) {
        // Time's up, auto-complete
        action = 'complete';
      }
    }

    if (action === 'submit_answer') {
      // Update single answer
      const questionIndex = attempt.questions.findIndex(
        q => q.questionId.toString() === questionId
      );

      if (questionIndex === -1) {
        return NextResponse.json(
          { success: false, message: 'Question not found in attempt' },
          { status: 400 }
        );
      }

      // Update the answer
      attempt.questions[questionIndex].selectedAnswer = selectedAnswer;
      attempt.questions[questionIndex].timeSpent = timeSpent || 0;
      attempt.questions[questionIndex].skipped = false;

      // Calculate progress
      const answeredQuestions = attempt.questions.filter(q => 
        q.selectedAnswer !== null && q.selectedAnswer !== undefined && !q.skipped
      ).length;
      attempt.progress = Math.round((answeredQuestions / attempt.questions.length) * 100);

      await attempt.save();

      return NextResponse.json({
        success: true,
        data: { progress: attempt.progress },
        message: 'Answer submitted successfully'
      });

    } else if (action === 'complete') {
      // Complete the quiz attempt
      await completeQuizAttempt(attempt, user);

      return NextResponse.json({
        success: true,
        data: { 
          finalScore: attempt.finalScore,
          status: attempt.status 
        },
        message: 'Quiz completed successfully'
      });

    } else {
      return NextResponse.json(
        { success: false, message: 'Invalid action' },
        { status: 400 }
      );
    }

  } catch (error) {
    console.error('Update attempt error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update attempt' },
      { status: 500 }
    );
  }
}

// Helper function to complete quiz attempt
async function completeQuizAttempt(attempt, user) {
  // Get questions to calculate score
  const questionIds = attempt.questions.map(q => q.questionId);
  const questions = await Question.find({ 
    _id: { $in: questionIds } 
  }).lean();

  const questionMap = {};
  questions.forEach(q => {
    questionMap[q._id] = q;
  });

  let totalScore = 0;
  let totalPoints = 0;
  let correctAnswers = 0;
  let totalTimeSpent = 0;

  // Calculate scores and mark correct answers
  attempt.questions.forEach(attemptQ => {
    const question = questionMap[attemptQ.questionId];
    if (!question) return;

    totalPoints += question.points || 1;
    totalTimeSpent += attemptQ.timeSpent || 0;

    // Check if answer is correct
    if (attemptQ.selectedAnswer !== null && attemptQ.selectedAnswer !== undefined) {
      const isCorrect = Array.isArray(question.correctAnswer) 
        ? question.correctAnswer.includes(attemptQ.selectedAnswer)
        : question.correctAnswer === attemptQ.selectedAnswer;
      
      attemptQ.isCorrect = isCorrect;
      
      if (isCorrect) {
        correctAnswers++;
        totalScore += question.points || 1;
      }
    } else {
      attemptQ.isCorrect = false;
    }
  });

  // Calculate final score as percentage
  const finalScore = totalPoints > 0 ? Math.round((totalScore / totalPoints) * 100) : 0;

  // Update attempt
  attempt.status = 'completed';
  attempt.completedAt = new Date();
  attempt.finalScore = finalScore;
  attempt.timeSpent = totalTimeSpent;
  attempt.progress = 100;

  await attempt.save();

  // Update user stats
  const currentAvg = user.stats?.averageScore || 0;
  const currentCount = user.stats?.totalQuizzes || 0;
  const newAverage = currentCount > 0 
    ? Math.round(((currentAvg * currentCount) + finalScore) / (currentCount + 1))
    : finalScore;

  await User.findByIdAndUpdate(user._id, {
    $inc: { 
      'stats.totalQuizzes': 0, // Don't increment again, already done in start quiz
      'stats.totalTimeSpent': totalTimeSpent 
    },
    $set: {
      'stats.averageScore': newAverage,
      'stats.lastActive': new Date()
    }
  });

  // Award coins based on performance (if quiz is free)
  const quiz = await Quiz.findById(attempt.quizId);
  if (quiz && quiz.pricing?.type === 'free' && finalScore >= 70) {
    const rewardCoins = Math.floor(finalScore / 10); // 1 coin per 10% score
    
    await Wallet.findOneAndUpdate(
      { userId: user._id },
      { 
        $inc: { 
          coins: rewardCoins,
          'totalEarned.coins': rewardCoins 
        }
      }
    );

    // Create reward transaction
    await Transaction.create({
      userId: user._id,
      type: 'quiz_reward',
      direction: 'credit',
      amount: { coins: rewardCoins, credits: 0, quizCredits: 0 },
      description: `Quiz completion reward: ${quiz.title} (${finalScore}%)`,
      relatedTo: { quizId: quiz._id, quizAttemptId: attempt._id },
      status: 'completed'
    });
  }
} 