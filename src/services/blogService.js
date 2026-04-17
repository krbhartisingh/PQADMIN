import mongoose from 'mongoose';
import { connectDB } from '../lib/mongodb.js';
import { Blog, BlogCategory, User } from '../models/index.js';

export class BlogService {
  // ==================== BLOG CATEGORIES ====================
  
  /**
   * Get all blog categories with pagination and filtering
   */
  static async getCategories(options = {}) {
    try {
      await connectDB();
      
      const {
        page = 1,
        limit = 50,
        search = '',
        isActive = 'all',
        sortBy = 'order',
        sortOrder = 'asc'
      } = options;

      // Build match conditions
      const matchConditions = {};

      if (search) {
        matchConditions.$or = [
          { name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { keywords: { $in: [new RegExp(search, 'i')] } }
        ];
      }

      if (isActive !== 'all') {
        matchConditions.isActive = isActive === 'true';
      }

      // Build sort object
      const sortObject = {};
      sortObject[sortBy] = sortOrder === 'asc' ? 1 : -1;

      // Get total count
      const totalCount = await BlogCategory.countDocuments(matchConditions);
      const totalPages = Math.ceil(totalCount / limit);
      const skip = (page - 1) * limit;

      // Fetch categories
      const categories = await BlogCategory.find(matchConditions)
        .sort(sortObject)
        .skip(skip)
        .limit(limit)
        .lean();

      // Get summary statistics
      const summary = await BlogCategory.aggregate([
        {
          $group: {
            _id: null,
            totalCategories: { $sum: 1 },
            activeCategories: {
              $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
            }
          }
        }
      ]);

      return {
        success: true,
        data: {
          categories,
          pagination: {
            currentPage: page,
            totalPages,
            totalCount,
            hasNext: page < totalPages,
            hasPrev: page > 1,
            limit
          },
          summary: summary[0] || { totalCategories: 0, activeCategories: 0 }
        }
      };
    } catch (error) {
      console.error('Get categories error:', error);
      throw new Error('Failed to fetch categories');
    }
  }

  /**
   * Create a new blog category
   */
  static async createCategory(categoryData) {
    try {
      await connectDB();

      const {
        name,
        description,
        image,
        color,
        metaTitle,
        metaDescription,
        keywords,
        order
      } = categoryData;

      if (!name) {
        throw new Error('Category name is required');
      }

      // Check for duplicate slug
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      const existingCategory = await BlogCategory.findOne({ slug });
      if (existingCategory) {
        throw new Error('Category with this name already exists');
      }

      const newCategory = new BlogCategory({
        name: name.trim(),
        slug: slug, // Use the generated slug
        description: description?.trim() || '',
        image: image || null,
        color: color || '#3B82F6',
        metaTitle: metaTitle?.trim() || '',
        metaDescription: metaDescription?.trim() || '',
        keywords: keywords || [],
        order: order || 0,
        isActive: true
      });

      await newCategory.save();

      return {
        success: true,
        message: 'Category created successfully',
        data: newCategory
      };
    } catch (error) {
      console.error('Create category error:', error);
      throw new Error(error.message || 'Failed to create category');
    }
  }

  /**
   * Update a blog category
   */
  static async updateCategory(categoryId, updateData) {
    try {
      await connectDB();

      const category = await BlogCategory.findById(categoryId);
      if (!category) {
        throw new Error('Category not found');
      }

      // Check for duplicate slug if name is being updated
      if (updateData.name && updateData.name !== category.name) {
        const slug = updateData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        const existingCategory = await BlogCategory.findOne({ 
          slug, 
          _id: { $ne: categoryId } 
        });
        if (existingCategory) {
          throw new Error('Category with this name already exists');
        }
      }

      const updatedCategory = await BlogCategory.findByIdAndUpdate(
        categoryId,
        { $set: updateData },
        { new: true, runValidators: true }
      );

      return {
        success: true,
        message: 'Category updated successfully',
        data: updatedCategory
      };
    } catch (error) {
      console.error('Update category error:', error);
      throw new Error(error.message || 'Failed to update category');
    }
  }

  /**
   * Delete a blog category
   */
  static async deleteCategory(categoryId) {
    try {
      await connectDB();

      // Check if category has blogs
      const blogCount = await Blog.countDocuments({ category: categoryId });
      if (blogCount > 0) {
        throw new Error('Cannot delete category that has blogs. Please move or delete blogs first.');
      }

      const category = await BlogCategory.findByIdAndDelete(categoryId);
      if (!category) {
        throw new Error('Category not found');
      }

      return {
        success: true,
        message: 'Category deleted successfully'
      };
    } catch (error) {
      console.error('Delete category error:', error);
      throw new Error(error.message || 'Failed to delete category');
    }
  }

  // ==================== BLOGS ====================

  /**
   * Get all blogs with pagination and filtering
   */
  static async getBlogs(options = {}) {
    try {
      await connectDB();
      
      const {
        page = 1,
        limit = 20,
        search = '',
        status = 'all',
        category = 'all',
        author = 'all',
        isActive = 'all',
        isFeatured = 'all',
        sortBy = 'publishedAt',
        sortOrder = 'desc'
      } = options;

      // Build match conditions
      const matchConditions = {};

      if (search) {
        matchConditions.$or = [
          { title: { $regex: search, $options: 'i' } },
          { excerpt: { $regex: search, $options: 'i' } },
          { content: { $regex: search, $options: 'i' } },
          { tags: { $in: [new RegExp(search, 'i')] } },
          { keywords: { $in: [new RegExp(search, 'i')] } }
        ];
      }

      if (status !== 'all') {
        matchConditions.status = status;
      }

      if (category !== 'all') {
        matchConditions.category = category;
      }

      if (author !== 'all') {
        matchConditions.author = author;
      }

      if (isActive !== 'all') {
        matchConditions.isActive = isActive === 'true';
      }

      if (isFeatured !== 'all') {
        matchConditions.isFeatured = isFeatured === 'true';
      }

      // Build sort object
      const sortObject = {};
      sortObject[sortBy] = sortOrder === 'asc' ? 1 : -1;

      // Get total count
      const totalCount = await Blog.countDocuments(matchConditions);
      const totalPages = Math.ceil(totalCount / limit);
      const skip = (page - 1) * limit;

      // Fetch blogs with population
      const blogs = await Blog.find(matchConditions)
        .populate('author', 'name')
        .populate('category', 'name slug color')
        .sort(sortObject)
        .skip(skip)
        .limit(limit)
        .lean();

      // Get summary statistics
      const summary = await Blog.aggregate([
        {
          $group: {
            _id: null,
            totalBlogs: { $sum: 1 },
            publishedBlogs: {
              $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] }
            },
            draftBlogs: {
              $sum: { $cond: [{ $eq: ['$status', 'draft'] }, 1, 0] }
            },
            featuredBlogs: {
              $sum: { $cond: [{ $eq: ['$isFeatured', true] }, 1, 0] }
            }
          }
        }
      ]);

      return {
        success: true,
        data: {
          blogs,
          pagination: {
            currentPage: page,
            totalPages,
            totalCount,
            hasNext: page < totalPages,
            hasPrev: page > 1,
            limit
          },
          summary: summary[0] || { 
            totalBlogs: 0, 
            publishedBlogs: 0, 
            draftBlogs: 0, 
            featuredBlogs: 0 
          }
        }
      };
    } catch (error) {
      console.error('Get blogs error:', error);
      throw new Error('Failed to fetch blogs');
    }
  }

  /**
   * Get a single blog by ID or slug
   */
  static async getBlogById(identifier) {
    try {
      await connectDB();

      const query = mongoose.Types.ObjectId.isValid(identifier) 
        ? { _id: identifier }
        : { slug: identifier };

      const blog = await Blog.findOne(query)
        .populate('author', 'name')
        .populate('category', 'name slug color')
        .populate('relatedBlogs', 'title slug excerpt featuredImage publishedAt')
        .lean();

      if (!blog) {
        throw new Error('Blog not found');
      }

      return {
        success: true,
        data: blog
      };
    } catch (error) {
      console.error('Get blog error:', error);
      throw new Error(error.message || 'Failed to fetch blog');
    }
  }

  /**
   * Create a new blog
   */
  static async createBlog(blogData, authorId) {
    try {
      await connectDB();

      console.log('BlogService.createBlog called with authorId:', authorId);
      console.log('BlogService.createBlog called with blogData:', blogData);

      // Convert authorId to ObjectId if it's a string
      const mongoose = await import('mongoose');
      const authorObjectId = mongoose.Types.ObjectId.isValid(authorId) 
        ? new mongoose.Types.ObjectId(authorId) 
        : authorId;

      console.log('Converted authorId to ObjectId:', authorObjectId);

      const {
        title,
        excerpt,
        content,
        featuredImage,
        category,
        tags,
        metaTitle,
        metaDescription,
        keywords,
        status = 'draft',
        isFeatured = false,
        scheduledAt,
        relatedBlogs
      } = blogData;

      if (!title || !excerpt || !content || !category) {
        throw new Error('Title, excerpt, content, and category are required');
      }

      // Verify category exists
      const categoryExists = await BlogCategory.findById(category);
      if (!categoryExists) {
        throw new Error('Invalid category');
      }

      // Check for duplicate slug
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      const existingBlog = await Blog.findOne({ slug });
      if (existingBlog) {
        throw new Error('Blog with this title already exists');
      }

      // Calculate reading time
      const wordCount = content.split(/\s+/).length;
      const readingTime = Math.ceil(wordCount / 200);

      const newBlog = new Blog({
        title: title.trim(),
        slug: slug, // Use the generated slug
        excerpt: excerpt.trim(),
        content,
        featuredImage: featuredImage || null,
        author: authorObjectId, // Use the converted ObjectId
        category,
        tags: tags || [],
        metaTitle: metaTitle?.trim() || '',
        metaDescription: metaDescription?.trim() || '',
        keywords: keywords || [],
        status,
        isFeatured,
        scheduledAt: scheduledAt || null,
        relatedBlogs: relatedBlogs || [],
        readingTime,
        isActive: true
      });

      console.log('New blog object created:', {
        title: newBlog.title,
        slug: newBlog.slug,
        author: newBlog.author,
        category: newBlog.category
      });

      // Set publishedAt if status is published
      if (status === 'published') {
        newBlog.publishedAt = new Date();
      }

      await newBlog.save();

      // Populate the saved blog
      await newBlog.populate([
        { path: 'author', select: 'name' },
        { path: 'category', select: 'name slug color' }
      ]);

      return {
        success: true,
        message: 'Blog created successfully',
        data: newBlog
      };
    } catch (error) {
      console.error('Create blog error:', error);
      throw new Error(error.message || 'Failed to create blog');
    }
  }

  /**
   * Update a blog
   */
  static async updateBlog(blogId, updateData, authorId) {
    try {
      await connectDB();

      const blog = await Blog.findById(blogId);
      if (!blog) {
        throw new Error('Blog not found');
      }

      // Check if user is author or admin
      if (blog.author.toString() !== authorId) {
        // You might want to check if user is admin here
        throw new Error('Unauthorized to update this blog');
      }

      // Check for duplicate slug if title is being updated
      if (updateData.title && updateData.title !== blog.title) {
        const slug = updateData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        const existingBlog = await Blog.findOne({ 
          slug, 
          _id: { $ne: blogId } 
        });
        if (existingBlog) {
          throw new Error('Blog with this title already exists');
        }
      }

      // Verify category exists if being updated
      if (updateData.category) {
        const categoryExists = await BlogCategory.findById(updateData.category);
        if (!categoryExists) {
          throw new Error('Invalid category');
        }
      }

      // Calculate reading time if content is updated
      if (updateData.content) {
        const wordCount = updateData.content.split(/\s+/).length;
        updateData.readingTime = Math.ceil(wordCount / 200);
      }

      // Set publishedAt if status changes to published
      if (updateData.status === 'published' && blog.status !== 'published') {
        updateData.publishedAt = new Date();
      }

      const updatedBlog = await Blog.findByIdAndUpdate(
        blogId,
        { $set: updateData },
        { new: true, runValidators: true }
      ).populate([
        { path: 'author', select: 'name' },
        { path: 'category', select: 'name slug color' }
      ]);

      return {
        success: true,
        message: 'Blog updated successfully',
        data: updatedBlog
      };
    } catch (error) {
      console.error('Update blog error:', error);
      throw new Error(error.message || 'Failed to update blog');
    }
  }

  /**
   * Delete a blog
   */
  static async deleteBlog(blogId, authorId) {
    try {
      await connectDB();

      const blog = await Blog.findById(blogId);
      if (!blog) {
        throw new Error('Blog not found');
      }

      // Check if user is author or admin
      if (blog.author.toString() !== authorId) {
        // You might want to check if user is admin here
        throw new Error('Unauthorized to delete this blog');
      }

      await Blog.findByIdAndDelete(blogId);

      return {
        success: true,
        message: 'Blog deleted successfully'
      };
    } catch (error) {
      console.error('Delete blog error:', error);
      throw new Error(error.message || 'Failed to delete blog');
    }
  }

  /**
   * Increment blog view count
   */
  static async incrementViewCount(blogId) {
    try {
      await connectDB();

      const blog = await Blog.findByIdAndUpdate(
        blogId,
        { $inc: { viewCount: 1 } },
        { new: true }
      );

      if (!blog) {
        throw new Error('Blog not found');
      }

      return {
        success: true,
        data: { viewCount: blog.viewCount }
      };
    } catch (error) {
      console.error('Increment view count error:', error);
      throw new Error('Failed to increment view count');
    }
  }

  /**
   * Get featured blogs
   */
  static async getFeaturedBlogs(limit = 5) {
    try {
      await connectDB();

      const blogs = await Blog.find({
        status: 'published',
        isActive: true,
        isFeatured: true,
        publishedAt: { $lte: new Date() }
      })
      .populate('author', 'name')
      .populate('category', 'name slug color')
      .sort({ publishedAt: -1 })
      .limit(limit)
      .lean();

      return {
        success: true,
        data: blogs
      };
    } catch (error) {
      console.error('Get featured blogs error:', error);
      throw new Error('Failed to fetch featured blogs');
    }
  }

  /**
   * Get recent blogs
   */
  static async getRecentBlogs(limit = 10) {
    try {
      await connectDB();

      const blogs = await Blog.find({
        status: 'published',
        isActive: true,
        publishedAt: { $lte: new Date() }
      })
      .populate('author', 'name')
      .populate('category', 'name slug color')
      .sort({ publishedAt: -1 })
      .limit(limit)
      .lean();

      return {
        success: true,
        data: blogs
      };
    } catch (error) {
      console.error('Get recent blogs error:', error);
      throw new Error('Failed to fetch recent blogs');
    }
  }

  /**
   * Get blogs by category
   */
  static async getBlogsByCategory(categorySlug, options = {}) {
    try {
      await connectDB();

      const category = await BlogCategory.findOne({ slug: categorySlug });
      if (!category) {
        throw new Error('Category not found');
      }

      const {
        page = 1,
        limit = 20,
        sortBy = 'publishedAt',
        sortOrder = 'desc'
      } = options;

      const matchConditions = {
        category: category._id,
        status: 'published',
        isActive: true,
        publishedAt: { $lte: new Date() }
      };

      const sortObject = {};
      sortObject[sortBy] = sortOrder === 'asc' ? 1 : -1;

      const totalCount = await Blog.countDocuments(matchConditions);
      const totalPages = Math.ceil(totalCount / limit);
      const skip = (page - 1) * limit;

      const blogs = await Blog.find(matchConditions)
        .populate('author', 'name')
        .populate('category', 'name slug color')
        .sort(sortObject)
        .skip(skip)
        .limit(limit)
        .lean();

      return {
        success: true,
        data: {
          category,
          blogs,
          pagination: {
            currentPage: page,
            totalPages,
            totalCount,
            hasNext: page < totalPages,
            hasPrev: page > 1,
            limit
          }
        }
      };
    } catch (error) {
      console.error('Get blogs by category error:', error);
      throw new Error(error.message || 'Failed to fetch blogs by category');
    }
  }
}
