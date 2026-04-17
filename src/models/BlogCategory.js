import mongoose from 'mongoose';

const blogCategorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    unique: true
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  image: {
    type: String,
    default: null
  },
  color: {
    type: String,
    default: '#3B82F6' // Default blue color
  },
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
  isActive: {
    type: Boolean,
    default: true
  },
  order: {
    type: Number,
    default: 0
  },
  // SEO and analytics
  viewCount: {
    type: Number,
    default: 0
  },
  // Blog count for this category (calculated field)
  blogCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes for better performance
blogCategorySchema.index({ slug: 1 });
blogCategorySchema.index({ isActive: 1, order: 1 });
blogCategorySchema.index({ name: 1 });
blogCategorySchema.index({ keywords: 1 });

// Pre-save middleware to generate slug if not provided
blogCategorySchema.pre('save', function(next) {
  if (!this.slug && this.name) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
  next();
});

// Virtual for URL
blogCategorySchema.virtual('url').get(function() {
  return `/blogs/category/${this.slug}`;
});

// Ensure virtual fields are serialized
blogCategorySchema.set('toJSON', { virtuals: true });

const BlogCategory = mongoose.models.BlogCategory || mongoose.model('BlogCategory', blogCategorySchema);

export default BlogCategory;
