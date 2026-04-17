'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '../../../components/ui/dialog';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '../../../components/ui/table';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '../../../components/ui/dropdown-menu';
import { 
  Plus, 
  Search, 
  MoreHorizontal, 
  Edit, 
  Trash2, 
  Eye, 
  EyeOff,
  Filter,
  ArrowUpDown,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { useBlogCategories, useBlogCategoryActions } from '../../../hooks/useBlog.js';
import { toast } from 'sonner';
import ImageUpload from '../../../components/ImageUpload.jsx';

export default function BlogCategoriesPage() {
  const [search, setSearch] = useState('');
  const [isActive, setIsActive] = useState('all');
  const [sortBy, setSortBy] = useState('order');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    image: '',
    color: '#3B82F6',
    metaTitle: '',
    metaDescription: '',
    keywords: [],
    order: 0
  });

  const {
    categories,
    loading,
    error,
    pagination,
    summary,
    refresh
  } = useBlogCategories({
    page,
    search,
    isActive,
    sortBy,
    sortOrder,
    isAdmin: true
  });

  const {
    loading: actionLoading,
    error: actionError,
    createCategory,
    updateCategory,
    deleteCategory,
    toggleCategoryStatus
  } = useBlogCategoryActions();

  useEffect(() => {
    if (actionError) {
      toast.error(actionError);
    }
  }, [actionError]);

  const handleCreateCategory = async () => {
    try {
      // Validate form data
      if (!formData.name || formData.name.trim() === '') {
        toast.error('Category name is required');
        return;
      }

      if (!formData.slug || formData.slug.trim() === '') {
        toast.error('Category slug is required');
        return;
      }

      console.log('Creating category with form data:', formData);
      await createCategory(formData);
      toast.success('Blog category created successfully');
      setIsCreateDialogOpen(false);
      resetForm();
      refresh();
    } catch (error) {
      console.error('Error creating category:', error);
      toast.error(error.message || 'Failed to create category');
    }
  };

  const handleUpdateCategory = async () => {
    try {
      await updateCategory(selectedCategory._id, formData);
      toast.success('Blog category updated successfully');
      setIsEditDialogOpen(false);
      resetForm();
      setSelectedCategory(null);
      refresh();
    } catch (error) {
      toast.error(error.message || 'Failed to update category');
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    if (window.confirm('Are you sure you want to delete this category?')) {
      try {
        await deleteCategory(categoryId);
        toast.success('Blog category deleted successfully');
        refresh();
      } catch (error) {
        toast.error(error.message || 'Failed to delete category');
      }
    }
  };

  const handleToggleStatus = async (categoryId, currentStatus) => {
    try {
      await toggleCategoryStatus(categoryId, 'toggle-status');
      toast.success(`Category ${!currentStatus ? 'activated' : 'deactivated'} successfully`);
      refresh();
    } catch (error) {
      toast.error(error.message || 'Failed to update category status');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      slug: '',
      description: '',
      image: '',
      color: '#3B82F6',
      metaTitle: '',
      metaDescription: '',
      keywords: [],
      order: 0
    });
  };

  const openEditDialog = (category) => {
    setSelectedCategory(category);
    setFormData({
      name: category.name,
      slug: category.slug || '',
      description: category.description || '',
      image: category.image || '',
      color: category.color || '#3B82F6',
      metaTitle: category.metaTitle || '',
      metaDescription: category.metaDescription || '',
      keywords: category.keywords || [],
      order: category.order || 0
    });
    setIsEditDialogOpen(true);
  };

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  const getSortIcon = (column) => {
    if (sortBy !== column) return <ArrowUpDown className="h-4 w-4" />;
    return sortOrder === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />;
  };

  if (loading && categories.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading blog categories...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Blog Categories</h1>
        <p className="text-gray-600 mt-1">Manage blog categories for your content</p>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - Create Category Form */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Create New Category
              </CardTitle>
              <CardDescription>
                Add a new category to organize your blog content.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CategoryForm 
                formData={formData} 
                setFormData={setFormData} 
              />
              <div className="flex gap-2 mt-6">
                <Button 
                  onClick={handleCreateCategory} 
                  disabled={actionLoading}
                  className="flex-1"
                >
                  {actionLoading ? 'Creating...' : 'Create Category'}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={resetForm}
                  disabled={actionLoading}
                >
                  Reset
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Categories List */}
        <div className="space-y-6">
          {/* Summary Cards */}
          {summary && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card>
                <CardContent className="px-4">
                  <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Plus className="h-5 w-5 text-blue-600" />
                    </div>
                    <div className="ml-3">
                      <p className="text-xs font-medium text-gray-600">Total</p>
                      <p className="text-lg font-bold text-gray-900">{summary.totalCategories}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="px-4">
                  <div className="flex items-center">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Eye className="h-5 w-5 text-green-600" />
                    </div>
                    <div className="ml-3">
                      <p className="text-xs font-medium text-gray-600">Active</p>
                      <p className="text-lg font-bold text-gray-900">{summary.activeCategories}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="px-4">
                  <div className="flex items-center">
                    <div className="p-2 bg-orange-100 rounded-lg">
                      <EyeOff className="h-5 w-5 text-orange-600" />
                    </div>
                    <div className="ml-3">
                      <p className="text-xs font-medium text-gray-600">Inactive</p>
                      <p className="text-lg font-bold text-gray-900">{summary.totalCategories - summary.activeCategories}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Filters */}
          <Card>
            <CardContent className="px-6">
              <div className="flex flex-col gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search categories..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <div className="flex gap-2">
                  <select
                    value={isActive}
                    onChange={(e) => setIsActive(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm flex-1"
                  >
                    <option value="all">All Status</option>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm flex-1"
                  >
                    <option value="order">Order</option>
                    <option value="name">Name</option>
                    <option value="createdAt">Created</option>
                  </select>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  >
                    {sortOrder === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Categories Table */}
          <Card>
            <CardHeader>
              <CardTitle>Categories List</CardTitle>
              <CardDescription>
                Manage and organize your blog categories
              </CardDescription>
            </CardHeader>
        <CardContent className="px-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="cursor-pointer" onClick={() => handleSort('name')}>
                    <div className="flex items-center gap-2">
                      Name {getSortIcon('name')}
                    </div>
                  </TableHead>
                  <TableHead className="hidden sm:table-cell">Description</TableHead>
                  <TableHead className="cursor-pointer" onClick={() => handleSort('order')}>
                    <div className="flex items-center gap-2">
                      Order {getSortIcon('order')}
                    </div>
                  </TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell cursor-pointer" onClick={() => handleSort('createdAt')}>
                    <div className="flex items-center gap-2">
                      Created {getSortIcon('createdAt')}
                    </div>
                  </TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
            <TableBody>
              {categories.map((category) => (
                <TableRow key={category._id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-3">
                      {category.image ? (
                        <img
                          src={category.image}
                          alt={category.name}
                          className="w-10 h-10 rounded-lg object-cover border border-gray-200"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                          <span className="text-gray-400 text-sm">📁</span>
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-medium truncate">{category.name}</div>
                        <div className="text-sm text-gray-500">/{category.slug}</div>
                        {category.description && (
                          <div className="text-xs text-gray-500 truncate sm:hidden mt-1">
                            {category.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <div className="max-w-xs truncate">
                      {category.description || 'No description'}
                    </div>
                  </TableCell>
                  <TableCell>{category.order}</TableCell>
                  <TableCell>
                    <Badge variant={category.isActive ? 'default' : 'secondary'}>
                      {category.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {new Date(category.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEditDialog(category)}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => handleToggleStatus(category._id, category.isActive)}
                        >
                          {category.isActive ? (
                            <>
                              <EyeOff className="mr-2 h-4 w-4" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <Eye className="mr-2 h-4 w-4" />
                              Activate
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => handleDeleteCategory(category._id)}
                          className="text-red-600"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            </Table>
          </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-6 border-t">
                <div className="text-sm text-gray-700">
                  Showing {((pagination.currentPage - 1) * pagination.limit) + 1} to{' '}
                  {Math.min(pagination.currentPage * pagination.limit, pagination.totalCount)} of{' '}
                  {pagination.totalCount} results
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(page - 1)}
                    disabled={!pagination.hasPrev}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(page + 1)}
                    disabled={!pagination.hasNext}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle>Edit Blog Category</DialogTitle>
            <DialogDescription>
              Update the category information.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-6">
            <CategoryForm 
              formData={formData} 
              setFormData={setFormData} 
            />
          </div>
          <DialogFooter className="flex-shrink-0 border-t pt-4 mt-4">
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateCategory} disabled={actionLoading}>
              {actionLoading ? 'Updating...' : 'Update Category'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Category Form Component
function CategoryForm({ formData, setFormData }) {
  const handleKeywordsChange = (value) => {
    const keywords = value.split(',').map(k => k.trim()).filter(k => k);
    setFormData({ ...formData, keywords });
  };

  return (
    <div className="space-y-6 py-2 px-6">
      {/* Basic Information */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-900 border-b pb-2">Basic Information</h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700">Name *</label>
            <Input
              value={formData.name}
              onChange={(e) => {
                const name = e.target.value;
                const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
                setFormData({ ...formData, name, slug });
              }}
              placeholder="Category name"
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">Slug *</label>
            <Input
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
              placeholder="category-slug"
              className="mt-1"
            />
            <p className="text-xs text-gray-500 mt-1">URL-friendly identifier</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700">Order</label>
            <Input
              type="number"
              value={formData.order}
              onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
              placeholder="0"
              className="mt-1"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Category description"
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm mt-1"
            rows={2}
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700">Category Image</label>
          <ImageUpload
            value={formData.image}
            onChange={(url) => setFormData({ ...formData, image: url })}
            placeholder="Upload category image"
            className="mt-1"
            maxSize={2 * 1024 * 1024} // 2MB
            aspectRatio="16/9"
            title={formData.name || 'category'}
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700">Color</label>
          <div className="flex items-center gap-2 mt-1">
            <Input
              type="color"
              value={formData.color}
              onChange={(e) => setFormData({ ...formData, color: e.target.value })}
              className="w-12 h-10 p-1 border border-gray-300 rounded-md"
            />
            <Input
              value={formData.color}
              onChange={(e) => setFormData({ ...formData, color: e.target.value })}
              placeholder="#3B82F6"
              className="flex-1"
            />
          </div>
        </div>
      </div>

      {/* SEO Settings */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-gray-900 border-b pb-2">SEO Settings</h3>
        
        <div>
          <label className="text-sm font-medium text-gray-700">Keywords</label>
          <Input
            value={formData.keywords.join(', ')}
            onChange={(e) => handleKeywordsChange(e.target.value)}
            placeholder="keyword1, keyword2, keyword3"
            className="mt-1"
          />
          <p className="text-xs text-gray-500 mt-1">Separate keywords with commas</p>
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700">Meta Title</label>
          <Input
            value={formData.metaTitle}
            onChange={(e) => setFormData({ ...formData, metaTitle: e.target.value })}
            placeholder="SEO meta title"
            className="mt-1"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700">Meta Description</label>
          <textarea
            value={formData.metaDescription}
            onChange={(e) => setFormData({ ...formData, metaDescription: e.target.value })}
            placeholder="SEO meta description"
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm mt-1"
            rows={2}
          />
        </div>
      </div>
    </div>
  );
}
