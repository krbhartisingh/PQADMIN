'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth.js';

export const useBlogs = (options = {}) => {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [summary, setSummary] = useState(null);
  const auth = useAuth();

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
    sortOrder = 'desc',
    isAdmin = false
  } = options;

  const fetchBlogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(search && { search }),
        ...(status !== 'all' && { status }),
        ...(category !== 'all' && { category }),
        ...(author !== 'all' && { author }),
        ...(isActive !== 'all' && { isActive }),
        ...(isFeatured !== 'all' && { isFeatured }),
        sortBy,
        sortOrder
      });

      const endpoint = isAdmin ? '/api/admin/blogs' : '/api/blogs';
      
      // Use authenticated request for admin, regular fetch for public
      const response = isAdmin 
        ? await fetch(`${endpoint}?${params}`)
        : await fetch(`${endpoint}?${params}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch blogs');
      }

      const data = await response.json();
      
      if (data.success) {
        setBlogs(data.data.blogs);
        setPagination(data.data.pagination);
        setSummary(data.data.summary);
      } else {
        throw new Error(data.message || 'Failed to fetch blogs');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error fetching blogs:', err);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, status, category, author, isActive, isFeatured, sortBy, sortOrder, isAdmin, auth]);

  useEffect(() => {
    fetchBlogs();
  }, [fetchBlogs]);

  const refresh = useCallback(() => {
    fetchBlogs();
  }, [fetchBlogs]);

  return {
    blogs,
    loading,
    error,
    pagination,
    summary,
    refresh
  };
};

export const useBlog = (id, isAdmin = false) => {
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const auth = useAuth();

  const fetchBlog = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const endpoint = isAdmin ? `/api/admin/blogs/${id}` : `/api/blogs/${id}`;
      
      // Use authenticated request for admin, regular fetch for public
      const response = isAdmin 
        ? await fetch(endpoint)
        : await fetch(endpoint);
      
      if (!response.ok) {
        throw new Error('Failed to fetch blog');
      }

      const data = await response.json();
      
      if (data.success) {
        setBlog(data.data);
      } else {
        throw new Error(data.message || 'Failed to fetch blog');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error fetching blog:', err);
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin, auth]);

  useEffect(() => {
    if (id) {
      fetchBlog();
    }
  }, [fetchBlog]);

  return {
    blog,
    loading,
    error,
    refresh: fetchBlog
  };
};

export const useBlogCategories = (options = {}) => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [summary, setSummary] = useState(null);
  const auth = useAuth();

  const {
    page = 1,
    limit = 50,
    search = '',
    isActive = 'all',
    sortBy = 'order',
    sortOrder = 'asc',
    isAdmin = false
  } = options;

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(search && { search }),
        ...(isActive !== 'all' && { isActive }),
        sortBy,
        sortOrder
      });

      const endpoint = isAdmin ? '/api/admin/blog-categories' : '/api/blog-categories';
      
      // Use authenticated request for admin, regular fetch for public
      const response = isAdmin 
        ? await fetch(`${endpoint}?${params}`)
        : await fetch(`${endpoint}?${params}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch blog categories');
      }

      const data = await response.json();
      
      if (data.success) {
        setCategories(data.data.categories);
        setPagination(data.data.pagination);
        setSummary(data.data.summary);
      } else {
        throw new Error(data.message || 'Failed to fetch blog categories');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error fetching blog categories:', err);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, isActive, sortBy, sortOrder, isAdmin, auth]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const refresh = useCallback(() => {
    fetchCategories();
  }, [fetchCategories]);

  return {
    categories,
    loading,
    error,
    pagination,
    summary,
    refresh
  };
};

export const useBlogCategory = (id, isAdmin = false) => {
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const auth = useAuth();

  const fetchCategory = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const endpoint = isAdmin ? `/api/admin/blog-categories/${id}` : `/api/blog-categories/${id}`;
      const response = await fetch(endpoint);
      
      if (!response.ok) {
        throw new Error('Failed to fetch blog category');
      }

      const data = await response.json();
      
      if (data.success) {
        setCategory(data.data);
      } else {
        throw new Error(data.message || 'Failed to fetch blog category');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error fetching blog category:', err);
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin, auth]);

  useEffect(() => {
    if (id) {
      fetchCategory();
    }
  }, [fetchCategory]);

  return {
    category,
    loading,
    error,
    refresh: fetchCategory
  };
};

export const useFeaturedBlogs = (limit = 5) => {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const auth = useAuth();

  const fetchFeaturedBlogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/blogs/featured?limit=${limit}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch featured blogs');
      }

      const data = await response.json();
      
      if (data.success) {
        setBlogs(data.data);
      } else {
        throw new Error(data.message || 'Failed to fetch featured blogs');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error fetching featured blogs:', err);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchFeaturedBlogs();
  }, [fetchFeaturedBlogs]);

  return {
    blogs,
    loading,
    error,
    refresh: fetchFeaturedBlogs
  };
};

export const useRecentBlogs = (limit = 10) => {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const auth = useAuth();

  const fetchRecentBlogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/blogs/recent?limit=${limit}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch recent blogs');
      }

      const data = await response.json();
      
      if (data.success) {
        setBlogs(data.data);
      } else {
        throw new Error(data.message || 'Failed to fetch recent blogs');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error fetching recent blogs:', err);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchRecentBlogs();
  }, [fetchRecentBlogs]);

  return {
    blogs,
    loading,
    error,
    refresh: fetchRecentBlogs
  };
};

export const useBlogActions = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const createBlog = useCallback(async (blogData) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/admin/blogs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(blogData)
      });
      
      if (!response.ok) {
        throw new Error('Failed to create blog');
      }

      const data = await response.json();
      
      if (data.success) {
        return data;
      } else {
        throw new Error(data.message || 'Failed to create blog');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error creating blog:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateBlog = useCallback(async (blogId, updateData) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/admin/blogs/${blogId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData)
      });
      
      if (!response.ok) {
        throw new Error('Failed to update blog');
      }

      const data = await response.json();
      
      if (data.success) {
        return data;
      } else {
        throw new Error(data.message || 'Failed to update blog');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error updating blog:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteBlog = useCallback(async (blogId) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/admin/blogs/${blogId}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete blog');
      }

      const data = await response.json();
      
      if (data.success) {
        return data;
      } else {
        throw new Error(data.message || 'Failed to delete blog');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error deleting blog:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleBlogStatus = useCallback(async (blogId, action) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/admin/blogs', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          blogId,
          action
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to update blog status');
      }

      const data = await response.json();
      
      if (data.success) {
        return data;
      } else {
        throw new Error(data.message || 'Failed to update blog status');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error updating blog status:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    createBlog,
    updateBlog,
    deleteBlog,
    toggleBlogStatus
  };
};

export const useBlogCategoryActions = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const auth = useAuth();

  const createCategory = useCallback(async (categoryData) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/admin/blog-categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(categoryData)
      });
      
      if (!response.ok) {
        throw new Error('Failed to create blog category');
      }

      const data = await response.json();
      
      if (data.success) {
        return data;
      } else {
        throw new Error(data.message || 'Failed to create blog category');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error creating blog category:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateCategory = useCallback(async (categoryId, updateData) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/admin/blog-categories/${categoryId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData)
      });
      
      if (!response.ok) {
        throw new Error('Failed to update blog category');
      }

      const data = await response.json();
      
      if (data.success) {
        return data;
      } else {
        throw new Error(data.message || 'Failed to update blog category');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error updating blog category:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteCategory = useCallback(async (categoryId) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/admin/blog-categories?id=${categoryId}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete blog category');
      }

      const data = await response.json();
      
      if (data.success) {
        return data;
      } else {
        throw new Error(data.message || 'Failed to delete blog category');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error deleting blog category:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleCategoryStatus = useCallback(async (categoryId, action) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/admin/blog-categories', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          categoryId,
          action
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to update blog category status');
      }

      const data = await response.json();
      
      if (data.success) {
        return data;
      } else {
        throw new Error(data.message || 'Failed to update blog category status');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error updating blog category status:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    createCategory,
    updateCategory,
    deleteCategory,
    toggleCategoryStatus
  };
};
