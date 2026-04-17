import mongoose from 'mongoose';

const walletSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  // Balances
  coins: {
    type: Number,
    default: 0,
    min: 0
  },
  // Quiz generation credits
  quizGenerationCredits: {
    type: Number,
    default: 5, // Free credits for new users
    min: 0
  },
  // Subscription info
  subscription: {
    type: {
      type: String,
      enum: ['free', 'basic', 'premium', 'pro'],
      default: 'free'
    },
    startDate: Date,
    endDate: Date,
    isActive: {
      type: Boolean,
      default: false
    },
    autoRenew: {
      type: Boolean,
      default: false
    }
  },
  // Lifetime stats
  totalEarned: {
    coins: {
      type: Number,
      default: 0
    }
  },
  totalSpent: {
    coins: {
      type: Number,
      default: 0
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
walletSchema.index({ userId: 1 });

const Wallet = mongoose.models.Wallet || mongoose.model('Wallet', walletSchema);

export default Wallet; 