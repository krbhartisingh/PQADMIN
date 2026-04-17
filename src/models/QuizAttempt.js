import mongoose from 'mongoose';

const quizAttemptSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: true
  },
  // Attempt details
  startTime: {
    type: Date,
    required: true,
    default: Date.now
  },
  endTime: Date,
  status: {
    type: String,
    enum: ['started', 'completed', 'abandoned', 'timed_out'],
    default: 'started'
  },
  // User answers
  answers: [{
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true
    },
    userAnswer: String, // Selected option or answer text
    isCorrect: Boolean,
    timeTaken: Number, // seconds
    points: {
      type: Number,
      default: 0
    }
  }],
  // Results
  results: {
    totalQuestions: Number,
    correctAnswers: Number,
    wrongAnswers: Number,
    unanswered: Number,
    totalScore: Number,
    percentage: Number,
    timeTaken: Number, // total time in seconds
    isPassed: Boolean,
    rank: Number // among all attempts
  },
  // Payment info (for paid quizzes)
  payment: {
    amount: Number,
    currency: String,
    transactionId: String,
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending'
    }
  },
  // Prize info
  prize: {
    amount: Number,
    currency: String,
    status: {
      type: String,
      enum: ['not_eligible', 'pending', 'awarded', 'claimed'],
      default: 'not_eligible'
    },
    claimedAt: Date
  }
}, {
  timestamps: true
});

// Compound indexes
quizAttemptSchema.index({ userId: 1, quizId: 1 });
quizAttemptSchema.index({ quizId: 1, 'results.percentage': -1 }); // For leaderboard
quizAttemptSchema.index({ userId: 1, createdAt: -1 }); // For user history

const QuizAttempt = mongoose.models.QuizAttempt || mongoose.model('QuizAttempt', quizAttemptSchema);

export default QuizAttempt; 