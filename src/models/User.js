import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  profileImage: {
    type: String,
    default: null
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
    // Simple referral system
    referralCode: {
        type: String,
        unique: true,
        sparse: true,
        uppercase: true
      },
      referredBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
      },
      totalReferrals: {
        type: Number,
        default: 0
      },
  // User activity stats
  stats: {
    totalQuizzes: {
      type: Number,
      default: 0
    },
    totalScore: {
      type: Number,
      default: 0
    },
    averageScore: {
      type: Number,
      default: 0
    },
    quizzesGenerated: {
      type: Number,
      default: 0
    },
    lastActive: {
      type: Date,
      default: Date.now
    }
  },
  // Settings
  preferences: {
    language: {
      type: String,
      default: 'en'
    },
    notifications: {
      type: Boolean,
      default: true
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  // Account verification status
  accountStatus: {
    type: String,
    enum: ['temp', 'active', 'suspended', 'deleted'],
    default: 'temp' // New users start as temp until OTP verification
  },
  phoneVerified: {
    type: Boolean,
    default: false
  },
  phoneVerifiedAt: {
    type: Date,
    default: null
  },
  // Temp user expiry (will be deleted if not verified within 24 hours)
  tempUserExpiresAt: {
    type: Date,
    default: null, // Only set for actual temp users
    index: { 
      expireAfterSeconds: 0,
      partialFilterExpression: { 
        accountStatus: 'temp',
        tempUserExpiresAt: { $exists: true, $ne: null }
      }
    } // MongoDB will auto-delete only expired temp users
  }
}, {
  timestamps: true
});

// Indexes
userSchema.index({ phone: 1 });
userSchema.index({ role: 1 });

const User = mongoose.models.User || mongoose.model('User', userSchema);

export default User; 