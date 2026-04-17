import mongoose from 'mongoose';

/**
 * QuizUsage Schema - Tracks daily quiz generation per user
 * Used for enforcing daily limits server-side
 */
const QuizUsageSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true
  },
  date: {
    type: String, // Format: YYYY-MM-DD
    required: true,
    index: true
  },
  quizCount: {
    type: Number,
    default: 0,
    min: 0
  },
  lastGeneratedAt: {
    type: Date,
    default: Date.now
  },
  // Store quiz metadata for analytics (optional)
  quizzes: [{
    generatedAt: { type: Date, default: Date.now },
    type: { type: String, enum: ['scan_notes', 'topic_based'] },
    subject: { type: String },
    topic: { type: String },
    questionCount: { type: Number }
  }]
}, {
  timestamps: true
});

// Compound index for efficient queries
QuizUsageSchema.index({ userId: 1, date: 1 }, { unique: true });

// Method to increment quiz count
QuizUsageSchema.methods.incrementCount = async function(quizData = {}) {
  console.log('🔢 [incrementCount] BEFORE increment:', {
    quizCount: this.quizCount,
    userId: this.userId,
    date: this.date
  });
  
  this.quizCount += 1;
  this.lastGeneratedAt = new Date();
  
  console.log('🔢 [incrementCount] AFTER increment (before save):', {
    quizCount: this.quizCount,
    lastGeneratedAt: this.lastGeneratedAt
  });
  
  // Add quiz metadata if provided
  if (quizData.type) {
    this.quizzes.push({
      generatedAt: new Date(),
      type: quizData.type,
      subject: quizData.subject,
      topic: quizData.topic,
      questionCount: quizData.questionCount
    });
    console.log('📝 [incrementCount] Added quiz metadata:', quizData);
  }
  
  const saved = await this.save();
  
  console.log('💾 [incrementCount] AFTER save:', {
    quizCount: saved.quizCount,
    quizzesLength: saved.quizzes.length
  });
  
  return saved;
};

// Static method to get or create usage record for today
QuizUsageSchema.statics.getOrCreateToday = async function(userId) {
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  
  let usage = await this.findOne({ userId, date: today });
  
  if (!usage) {
    usage = await this.create({
      userId,
      date: today,
      quizCount: 0
    });
  }
  
  return usage;
};

// Static method to check if user can generate more quizzes
QuizUsageSchema.statics.canGenerate = async function(userId, limit = 1) {
  const usage = await this.getOrCreateToday(userId);
  
  return {
    canGenerate: usage.quizCount < limit,
    currentCount: usage.quizCount,
    limit: limit,
    remaining: Math.max(0, limit - usage.quizCount),
    resetsAt: this.getNextResetTime()
  };
};

// Static method to get next reset time (midnight UTC)
QuizUsageSchema.statics.getNextResetTime = function() {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  tomorrow.setUTCHours(0, 0, 0, 0);
  return tomorrow.toISOString();
};

// Static method to track quiz generation
QuizUsageSchema.statics.trackGeneration = async function(userId, quizData = {}) {
  const usage = await this.getOrCreateToday(userId);
  return await usage.incrementCount(quizData);
};

// Static method to get usage statistics
QuizUsageSchema.statics.getStatistics = async function(userId, days = 7) {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const startDateStr = startDate.toISOString().split('T')[0];
  const endDateStr = endDate.toISOString().split('T')[0];
  
  const usageRecords = await this.find({
    userId,
    date: { $gte: startDateStr, $lte: endDateStr }
  }).sort({ date: 1 });
  
  const totalQuizzes = usageRecords.reduce((sum, record) => sum + record.quizCount, 0);
  const averagePerDay = usageRecords.length > 0 ? totalQuizzes / usageRecords.length : 0;
  
  return {
    totalQuizzes,
    averagePerDay: Math.round(averagePerDay * 10) / 10,
    dailyBreakdown: usageRecords.map(record => ({
      date: record.date,
      count: record.quizCount
    }))
  };
};

const QuizUsage = mongoose.models.QuizUsage || mongoose.model('QuizUsage', QuizUsageSchema);

export default QuizUsage;

