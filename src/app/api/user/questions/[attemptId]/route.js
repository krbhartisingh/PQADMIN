import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { QuizAttempt, Question, User } from '../../../../../models/index.js';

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

export async function GET(request, { params }) {
  try {
    const user = await getUserFromRequest(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    const { attemptId } = params;
    const { searchParams } = new URL(request.url);
    const questionIndex = parseInt(searchParams.get('index')) || 0;
    const includeAll = searchParams.get('all') === 'true';

    await connectDB();

    // Find the quiz attempt
    const attempt = await QuizAttempt.findById(attemptId).lean();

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

    // Check if attempt is still active
    if (attempt.status !== 'in_progress') {
      return NextResponse.json(
        { success: false, message: 'Quiz attempt is no longer active' },
        { status: 400 }
      );
    }

    // Check time limit
    let timeRemaining = null;
    if (attempt.timeLimit) {
      const elapsedTime = Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000);
      timeRemaining = Math.max(0, (attempt.timeLimit * 60) - elapsedTime);
      
      // If time's up, don't allow access to questions
      if (timeRemaining <= 0) {
        return NextResponse.json(
          { success: false, message: 'Time limit exceeded' },
          { status: 410 }
        );
      }
    }

    // Get question IDs from attempt
    const questionIds = attempt.questions.map(q => q.questionId);

    if (includeAll) {
      // Return all questions for navigation/overview
      const questions = await Question.find({ 
        _id: { $in: questionIds },
        isActive: true 
      }).lean();

      // Create question lookup
      const questionMap = {};
      questions.forEach(q => {
        questionMap[q._id] = q;
      });

      // Prepare questions with attempt data (without correct answers)
      const questionsWithAttemptData = attempt.questions.map((attemptQ, index) => {
        const question = questionMap[attemptQ.questionId];
        if (!question) return null;

        return {
          index,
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
          skipped: attemptQ.skipped,
          isAnswered: attemptQ.selectedAnswer !== null && attemptQ.selectedAnswer !== undefined && !attemptQ.skipped
        };
      }).filter(q => q !== null);

      return NextResponse.json({
        success: true,
        data: {
          questions: questionsWithAttemptData,
          totalQuestions: questionsWithAttemptData.length,
          timeRemaining,
          attempt: {
            id: attempt._id,
            status: attempt.status,
            progress: attempt.progress || 0,
            startedAt: attempt.startedAt
          }
        }
      });

    } else {
      // Return single question by index
      if (questionIndex < 0 || questionIndex >= attempt.questions.length) {
        return NextResponse.json(
          { success: false, message: 'Invalid question index' },
          { status: 400 }
        );
      }

      const attemptQuestion = attempt.questions[questionIndex];
      const question = await Question.findById(attemptQuestion.questionId).lean();

      if (!question || !question.isActive) {
        return NextResponse.json(
          { success: false, message: 'Question not found or inactive' },
          { status: 404 }
        );
      }

      // Prepare single question response (without correct answer)
      const questionData = {
        index: questionIndex,
        id: question._id,
        questionText: question.questionText,
        questionType: question.questionType,
        options: question.options || [],
        difficulty: question.difficulty,
        points: question.points,
        timeToSolve: question.timeToSolve,
        order: question.order || questionIndex,
        
        // User's attempt data
        selectedAnswer: attemptQuestion.selectedAnswer,
        timeSpent: attemptQuestion.timeSpent,
        skipped: attemptQuestion.skipped,
        isAnswered: attemptQuestion.selectedAnswer !== null && attemptQuestion.selectedAnswer !== undefined && !attemptQuestion.skipped,
        
        // Navigation info
        isFirst: questionIndex === 0,
        isLast: questionIndex === attempt.questions.length - 1,
        totalQuestions: attempt.questions.length
      };

      // Add media/attachments if any
      if (question.attachments && question.attachments.length > 0) {
        questionData.attachments = question.attachments;
      }

      return NextResponse.json({
        success: true,
        data: {
          question: questionData,
          timeRemaining,
          attempt: {
            id: attempt._id,
            status: attempt.status,
            progress: attempt.progress || 0,
            startedAt: attempt.startedAt
          }
        }
      });
    }

  } catch (error) {
    console.error('Get questions error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch questions' },
      { status: 500 }
    );
  }
} 