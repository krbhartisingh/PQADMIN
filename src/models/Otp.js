import mongoose from 'mongoose';

const otpSchema = new mongoose.Schema({
  phone: {
    type: String,
    required: true,
    index: true
  },
  otp: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['register', 'login', 'setup', 'password_reset'],
    default: 'login'
  },
  attempts: {
    type: Number,
    default: 0,
    max: 3 // Maximum 3 attempts
  },
  validFor: {
    type: Number,
    default: 5 * 60 * 1000, // 5 minutes in milliseconds
    required: true
  },
  isUsed: {
    type: Boolean,
    default: false
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // For registration, user doesn't exist yet
  },
  metadata: {
    ip: String,
    userAgent: String,
    device: String
  }
}, {
  timestamps: true,
  strict: false // Allow extra fields during migration
});

// Compound index for efficient queries
otpSchema.index({ phone: 1, type: 1, isUsed: 1 });
otpSchema.index({ createdAt: 1 }); // For TTL and cleanup queries

// TTL index to auto-delete documents after validFor duration
otpSchema.index({ createdAt: 1 }, { expireAfterSeconds: 300 }); // 5 minutes default

// Static method to cleanup expired OTPs
otpSchema.statics.cleanupExpired = async function() {
  const now = new Date();
  return this.deleteMany({
    $or: [
      // Delete OTPs that have exceeded their validFor duration
      {
        $expr: {
          $gt: [
            now,
            { $add: ["$createdAt", "$validFor"] }
          ]
        }
      },
      // Delete used OTPs older than 24 hours
      { isUsed: true, createdAt: { $lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } }
    ]
  });
};

// Instance method to mark OTP as used
otpSchema.methods.markAsUsed = async function() {
  this.isUsed = true;
  return this.save();
};

// Instance method to increment attempts
otpSchema.methods.incrementAttempts = async function() {
  this.attempts += 1;
  return this.save();
};

// Instance method to check if OTP is still valid
otpSchema.methods.isValid = function() {
  const now = new Date();
  const expiryTime = new Date(this.createdAt.getTime() + this.validFor);
  return now <= expiryTime && !this.isUsed;
};

const Otp = mongoose.models.Otp || mongoose.model('Otp', otpSchema);

export default Otp; 