import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    required: true,
    enum: ['exam', 'board', 'subject', 'topic', 'language', 'quiztimer']
  },
  icon: {
    type: String,
    default: null
  },
  // For exam type: contains arrays of board IDs and subject IDs
  boardIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  }],
  subjectIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  }],
  // For subject type: contains array of topic IDs
  topicIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  }],
  // Quiz timer duration in minutes (NUMBER not string)
  duration: {
    type: Number,
    required: function() {
      return this.type === 'quiztimer';
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  order: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes for better performance
categorySchema.index({ type: 1, isActive: 1 });
categorySchema.index({ boardIds: 1 });
categorySchema.index({ subjectIds: 1 });
categorySchema.index({ topicIds: 1 });

const Category = mongoose.models.Category || mongoose.model('Category', categorySchema);

export default Category; 