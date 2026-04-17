import mongoose from 'mongoose';

const subscriptionPlanSchema = new mongoose.Schema({
  planId: {
    type: String,
    required: true,
    unique: true,
    enum: ['free', 'basic', 'premium', 'pro']
  },
  name: {
    type: String,
    required: true
  },
  displayName: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  price: {
    inr: {
      type: Number,
      required: true,
      min: 0
    }
  },
  duration: {
    value: {
      type: Number,
      required: true
    },
    unit: {
      type: String,
      enum: ['day', 'week', 'month', 'year', 'lifetime'],
      required: true
    }
  },
  features: {
    quizGenerationCredits: {
      type: Number,
      default: 0 // 0 means unlimited
    },
    dailyQuizLimit: {
      type: Number,
      default: 0 // 0 means unlimited
    },
    adFreeExperience: {
      type: Boolean,
      default: false // If true, user with this plan won't see ads
    },
    ganitgyaAccess: {
      type: Boolean,
      default: false
    },
    prioritySupport: {
      type: Boolean,
      default: false
    }
  },
  benefits: [{
    type: String
  }],
  stripedOut: [{
    type: String
  }],
  popular: {
    type: Boolean,
    default: false
  },
  recommended: {
    type: Boolean,
    default: false
  },
  color: {
    type: String,
    default: '#4A90E2'
  },
  icon: {
    type: String,
    default: 'workspace-premium'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  order: {
    type: Number,
    default: 0
  },
  razorpayPlanId: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

// Indexes
subscriptionPlanSchema.index({ planId: 1 });
subscriptionPlanSchema.index({ isActive: 1, order: 1 });

const SubscriptionPlan = mongoose.models.SubscriptionPlan || mongoose.model('SubscriptionPlan', subscriptionPlanSchema);

export default SubscriptionPlan;

