import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  questionText: {
    type: String,
    required: true
  },
  questionType: {
    type: String,
    enum: ['mcq', 'true_false', 'fill_blank'],
    default: 'mcq'
  },
  // MCQ Options
  options: [{
    text: {
      type: String,
      required: true
    },
    isCorrect: {
      type: Boolean,
      default: false
    }
  }],
  // Correct answer details
  correctAnswer: {
    text: String,
    explanation: String
  },
  // Category info (inherited from quiz but can be specific)
  categories: {
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    },
    topic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    }
  },
  // Difficulty and metadata
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  points: {
    type: Number,
    default: 1
  },
  timeToSolve: {
    type: Number, // seconds
    default: 60
  },
  // Question order in quiz
  order: {
    type: Number,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Ensure at least one correct answer in MCQ
questionSchema.pre('save', function(next) {
  if (this.questionType === 'mcq') {
    const hasCorrectAnswer = this.options.some(option => option.isCorrect);
    if (!hasCorrectAnswer) {
      return next(new Error('MCQ must have at least one correct answer'));
    }
  }
  next();
});

// Indexes
questionSchema.index({ quizId: 1, order: 1 });
questionSchema.index({ 'categories.subject': 1, 'categories.topic': 1 });

const Question = mongoose.models.Question || mongoose.model('Question', questionSchema);

export default Question; 