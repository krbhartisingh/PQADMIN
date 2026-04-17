import mongoose from 'mongoose';

const deletedAccountSchema = new mongoose.Schema({
  phoneNumber: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  }
}, {
  timestamps: true,
  collection: 'deletedaccounts' // Explicitly set collection name
});

// Indexes
deletedAccountSchema.index({ phoneNumber: 1 });
deletedAccountSchema.index({ createdAt: -1 });

const DeletedAccount = mongoose.models.DeletedAccount || mongoose.model('DeletedAccount', deletedAccountSchema);

export default DeletedAccount;

