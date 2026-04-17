import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: [
      // Earning types (coins)
      'quiz_reward', 'video_watch', 'referral_bonus', 'daily_bonus', 'spin_wheel', 'social_share',
      // Spending types
      'quiz_generation', 'coin_to_quiz_credit', 'withdrawal', 'purchase',
      // Subscription types
      'subscription_purchase', 'subscription_cancelled', 'subscription_renewal',
      // Other types
      'admin_adjustment', 'refund'
    ],
    required: true
  },
  // Transaction details
  amount: {
    coins: {
      type: Number,
      default: 0
    },
    quizCredits: {
      type: Number,
      default: 0
    }
  },
  // Transaction direction
  direction: {
    type: String,
    enum: ['credit', 'debit'],
    required: true
  },
  // Related entities
  relatedTo: {
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz'
    },
    quizAttemptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'QuizAttempt'
    },
    subscriptionId: String,
    videoId: String,
    referralUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  // Payment info (for purchases)
  payment: {
    gateway: String, // 'razorpay', 'paytm', etc.
    transactionId: String,
    orderId: String,
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'cancelled'],
      default: 'pending'
    }
  },
  // Description and metadata
  description: {
    type: String,
    required: true
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  },
  // Balances after transaction
  balanceAfter: {
    coins: Number,
    quizCredits: Number
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'cancelled'],
    default: 'completed'
  }
}, {
  timestamps: true
});

// Indexes
transactionSchema.index({ userId: 1, createdAt: -1 });
transactionSchema.index({ type: 1, direction: 1 });
transactionSchema.index({ 'payment.transactionId': 1 });

const Transaction = mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema);

export default Transaction; 