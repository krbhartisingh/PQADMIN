import mongoose from 'mongoose';

const quizSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['ai_generated', 'custom_admin', 'custom_user'],
    required: true
  },
  // Source information
  source: {
    type: {
      type: String,
      enum: ['image_scan', 'manual_selection', 'admin_created'],
      required: true
    },
    imageUrl: String, // For AI-generated from image
    originalText: String // Extracted text from image
  },
  // Category relationships
  categories: {
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true
    },
    board: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true
    },
    topic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    },
    language: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true
    },
    timer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true
    }
  },
  // Quiz settings
  settings: {
    totalQuestions: {
      type: Number,
      required: true
    },
    timeLimit: {
      type: Number, // in minutes
      required: true
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium'
    },
    passingScore: {
      type: Number,
      default: 60 // percentage
    }
  },
  // Pricing (for custom admin quizzes)
  pricing: {
    enrollmentPrice: {
      type: Number,
      default: 0 // 0 means free
    },
    prizeAmount: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'INR'
    }
  },
  // Creator info
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Status
  status: {
    type: String,
    enum: ['draft', 'active', 'inactive', 'archived'],
    default: 'active'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
quizSchema.index({ 'categories.subject': 1, 'categories.exam': 1 });
quizSchema.index({ type: 1, status: 1 });
quizSchema.index({ createdBy: 1 });

const Quiz = mongoose.models.Quiz || mongoose.model('Quiz', quizSchema);

export default Quiz; 