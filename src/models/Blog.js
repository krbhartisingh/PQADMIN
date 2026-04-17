import mongoose from 'mongoose';

const blogSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  excerpt: {
    type: String,
    required: true,
    trim: true,
    maxlength: 300
  },
  content: {
    type: String,
    required: true
  },
  featuredImage: {
    type: String,
    default: null
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BlogCategory',
    required: true
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  // SEO fields
  metaTitle: {
    type: String,
    trim: true,
    default: ''
  },
  metaDescription: {
    type: String,
    trim: true,
    default: ''
  },
  keywords: [{
    type: String,
    trim: true
  }],
  // Status and visibility
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  // Publishing
  publishedAt: {
    type: Date,
    default: null
  },
  scheduledAt: {
    type: Date,
    default: null
  },
  // Analytics and engagement
  viewCount: {
    type: Number,
    default: 0
  },
  likeCount: {
    type: Number,
    default: 0
  },
  shareCount: {
    type: Number,
    default: 0
  },
  commentCount: {
    type: Number,
    default: 0
  },
  // Reading time estimation
  readingTime: {
    type: Number, // in minutes
    default: 0
  },
  // Related blogs
  relatedBlogs: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Blog'
  }],
  // Social media sharing
  socialShare: {
    facebook: {
      type: String,
      default: ''
    },
    twitter: {
      type: String,
      default: ''
    },
    linkedin: {
      type: String,
      default: ''
    }
  }
}, {
  timestamps: true
});

// Indexes for better performance
blogSchema.index({ slug: 1 });
blogSchema.index({ status: 1, isActive: 1, publishedAt: -1 });
blogSchema.index({ author: 1 });
blogSchema.index({ category: 1 });
blogSchema.index({ tags: 1 });
blogSchema.index({ isFeatured: 1 });
blogSchema.index({ keywords: 1 });
blogSchema.index({ publishedAt: -1, status: 1 });
blogSchema.index({ scheduledAt: 1 });

// Pre-save middleware
blogSchema.pre('save', function(next) {
  // Generate slug if not provided
  if (!this.slug && this.title) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  // Calculate reading time (approximate 200 words per minute)
  if (this.content) {
    const wordCount = this.content.split(/\s+/).length;
    this.readingTime = Math.ceil(wordCount / 200);
  }

  // Set publishedAt when status changes to published
  if (this.isModified('status') && this.status === 'published' && !this.publishedAt) {
    this.publishedAt = new Date();
  }

  next();
});

// Virtual for URL
blogSchema.virtual('url').get(function() {
  return `/blogs/${this.slug}`;
});

// Virtual for author name (populated)
blogSchema.virtual('authorName', {
  ref: 'User',
  localField: 'author',
  foreignField: '_id',
  justOne: true,
  options: { select: 'name' }
});

// Virtual for category name (populated)
blogSchema.virtual('categoryName', {
  ref: 'BlogCategory',
  localField: 'category',
  foreignField: '_id',
  justOne: true,
  options: { select: 'name slug' }
});

// Ensure virtual fields are serialized
blogSchema.set('toJSON', { virtuals: true });

// Static method to find published blogs
blogSchema.statics.findPublished = function() {
  return this.find({
    status: 'published',
    isActive: true,
    publishedAt: { $lte: new Date() }
  });
};

// Static method to find featured blogs
blogSchema.statics.findFeatured = function() {
  return this.find({
    status: 'published',
    isActive: true,
    isFeatured: true,
    publishedAt: { $lte: new Date() }
  });
};

// Instance method to increment view count
blogSchema.methods.incrementViewCount = function() {
  this.viewCount += 1;
  return this.save();
};

const Blog = mongoose.models.Blog || mongoose.model('Blog', blogSchema);

export default Blog;
