import mongoose from 'mongoose';

const userDeviceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  fcmToken: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  deviceType: {
    type: String,
    enum: ['web', 'android', 'ios'],
    default: 'web'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for data integrity
// Ensure one active device per user (partial unique index)
userDeviceSchema.index(
  { userId: 1 },
  { 
    unique: false, // We'll handle uniqueness in code
    partialFilterExpression: { isActive: true }
  }
);

// Compound index for efficient queries
userDeviceSchema.index({ userId: 1, isActive: 1 });
userDeviceSchema.index({ fcmToken: 1, isActive: 1 });

const UserDevice = mongoose.models.UserDevice || mongoose.model('UserDevice', userDeviceSchema);

export default UserDevice;
