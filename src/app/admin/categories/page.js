'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../../../components/ui/dialog';
import { Label } from '../../../components/ui/label';
import { Switch } from '../../../components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import { Checkbox } from '../../../components/ui/checkbox';
import { 
  Plus,
  Search,
  Filter,
  MoreVertical,
  Edit,
  Trash2,
  BookOpen,
  Users,
  Target,
  Eye,
  EyeOff,
  RefreshCw,
  Loader2,
  TreePine,
  Clock,
  Globe,
  GraduationCap,
  FileText,
  Languages,
  Timer
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';

export default function CategoriesPage() {
  // State
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [summary, setSummary] = useState({});
  
  // Filters
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  // Form data
  const [newCategoryData, setNewCategoryData] = useState({
    name: '',
    type: 'subject',
    icon: '',
    boardIds: [],
    subjectIds: [],
    topicIds: [],
    duration: '',
    order: 0
  });

  const [editCategoryData, setEditCategoryData] = useState({
    name: '',
    type: 'subject',
    icon: '',
    boardIds: [],
    subjectIds: [],
    topicIds: [],
    duration: '',
    order: 0
  });

  // Category types configuration
  const categoryTypes = [
    { value: 'exam', label: 'Exam', icon: GraduationCap, color: 'bg-blue-100 text-blue-800' },
    { value: 'board', label: 'Board', icon: FileText, color: 'bg-green-100 text-green-800' },
    { value: 'subject', label: 'Subject', icon: BookOpen, color: 'bg-purple-100 text-purple-800' },
    { value: 'topic', label: 'Topic', icon: Target, color: 'bg-orange-100 text-orange-800' },
    { value: 'language', label: 'Language', icon: Languages, color: 'bg-pink-100 text-pink-800' },
    { value: 'quiztimer', label: 'Quiz Timer', icon: Timer, color: 'bg-red-100 text-red-800' }
  ];

  // Tab configuration
  const tabConfig = [
    {
      value: 'all',
      label: 'All Categories',
      icon: TreePine,
      types: ['exam', 'board', 'subject', 'topic', 'language', 'quiztimer'],
      description: 'View all categories across all types'
    },
    {
      value: 'exams',
      label: 'Exams',
      icon: GraduationCap,
      types: ['exam'],
      description: 'Exam categories containing boards and subjects'
    },
    {
      value: 'boards',
      label: 'Boards',
      icon: FileText,
      types: ['board'],
      description: 'Educational boards and institutions'
    },
    {
      value: 'subjects',
      label: 'Subjects',
      icon: BookOpen,
      types: ['subject'],
      description: 'Academic subjects containing topics'
    },
    {
      value: 'others',
      label: 'Others',
      icon: Languages,
      types: ['topic', 'language', 'quiztimer'],
      description: 'Topics, languages and quiz timers'
    }
  ];

  // Get filtered categories for current tab
  const getFilteredCategories = () => {
    const currentTabConfig = tabConfig.find(tab => tab.value === activeTab);
    if (!currentTabConfig) return categories;
    
    if (activeTab === 'all') return categories;
    
    return categories.filter(category => 
      currentTabConfig.types.includes(category.type)
    );
  };

  // Get tab stats
  const getTabStats = (tabValue) => {
    const tabConfigItem = tabConfig.find(tab => tab.value === tabValue);
    if (!tabConfigItem) return { total: 0, active: 0 };

    if (tabValue === 'all') {
      return {
        total: summary.totalCategories || 0,
        active: summary.activeCategories || 0
      };
    }

    const tabCategories = categories.filter(cat => 
      tabConfigItem.types.includes(cat.type)
    );
    
    return {
      total: tabCategories.length,
      active: tabCategories.filter(cat => cat.isActive).length
    };
  };

  // Fetch categories
  const fetchCategories = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '100', // Increased to handle filtering client-side
        search,
        isActive: statusFilter
      });

      const response = await fetch(`/api/admin/categories?${params}`);
      const data = await response.json();

      if (data.success) {
        setCategories(data.data.categories);
        setPagination(data.data.pagination);
        setSummary(data.data.summary);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setLoading(false);
    }
  };

  // Create category
  const handleCreateCategory = async () => {
    try {
      const response = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newCategoryData,
          duration: newCategoryData.type === 'quiztimer' ? parseInt(newCategoryData.duration) : undefined
        })
      });

      const result = await response.json();
      if (result.success) {
        setCreateDialogOpen(false);
        setNewCategoryData({
          name: '', type: 'subject', icon: '', 
          boardIds: [], subjectIds: [], topicIds: [], 
          duration: '', order: 0
        });
        fetchCategories();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error creating category:', error);
      alert('Failed to create category');
    }
  };

  // Edit category
  const handleEditCategory = async (category) => {
    setSelectedCategory(category);
    setEditCategoryData({
      name: category.name,
      type: category.type,
      icon: category.icon || '',
      boardIds: category.boardIds?.map(b => b._id || b) || [],
      subjectIds: category.subjectIds?.map(s => s._id || s) || [],
      topicIds: category.topicIds?.map(t => t._id || t) || [],
      duration: category.duration || '',
      order: category.order || 0
    });
    setEditDialogOpen(true);
  };

  // Update category
  const handleUpdateCategory = async () => {
    try {
      const response = await fetch('/api/admin/categories', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryId: selectedCategory._id,
          action: 'update-details',
          data: {
            ...editCategoryData,
            duration: editCategoryData.type === 'quiztimer' ? parseInt(editCategoryData.duration) : undefined
          }
        })
      });

      const result = await response.json();
      if (result.success) {
        setEditDialogOpen(false);
        setSelectedCategory(null);
        fetchCategories();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error updating category:', error);
      alert('Failed to update category');
    }
  };

  // Category action handler
  const handleCategoryAction = async (categoryId, action, data = {}) => {
    try {
      const response = await fetch('/api/admin/categories', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryId, action, data })
      });

      const result = await response.json();
      if (result.success) {
        fetchCategories();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error updating category:', error);
      alert('Failed to update category');
    }
  };

  // Delete category
  const handleDeleteCategory = async (categoryId) => {
    if (!confirm('Are you sure you want to delete this category? This action cannot be undone.')) return;

    try {
      const response = await fetch(`/api/admin/categories?id=${categoryId}`, {
        method: 'DELETE'
      });

      const result = await response.json();
      if (result.success) {
        fetchCategories();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error deleting category:', error);
      alert('Failed to delete category');
    }
  };

  // Get type configuration
  const getTypeConfig = (type) => {
    return categoryTypes.find(t => t.value === type) || categoryTypes[0];
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  // Get categories by type for selection
  const getCategoriesByType = (type) => {
    return categories.filter(cat => cat.type === type && cat.isActive);
  };

  // Reset to first page when tab changes
  const handleTabChange = (value) => {
    setActiveTab(value);
    setPage(1);
  };

  useEffect(() => {
    fetchCategories();
  }, [page, search, statusFilter]);

  // Filter categories for current tab
  const filteredCategories = getFilteredCategories();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Categories</h1>
          <p className="text-gray-600 mt-1">
            Manage quiz categories with hierarchical relationships
          </p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Category
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Category</DialogTitle>
              <DialogDescription>
                Add a new category with relationships to other categories
              </DialogDescription>
            </DialogHeader>
            <CategoryForm 
              data={newCategoryData}
              setData={setNewCategoryData}
              onSubmit={handleCreateCategory}
              onCancel={() => setCreateDialogOpen(false)}
              categories={categories}
              categoryTypes={categoryTypes}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Global Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Total Categories</p>
                <p className="text-2xl font-bold text-gray-900">{summary.totalCategories || 0}</p>
              </div>
              <TreePine className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Active Categories</p>
                <p className="text-2xl font-bold text-gray-900">{summary.activeCategories || 0}</p>
              </div>
              <Target className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Exams</p>
                <p className="text-2xl font-bold text-gray-900">
                  {summary.typeCounts?.exam?.active || 0}
                </p>
              </div>
              <GraduationCap className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Subjects</p>
                <p className="text-2xl font-bold text-gray-900">
                  {summary.typeCounts?.subject?.active || 0}
                </p>
              </div>
              <BookOpen className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search categories..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="true">Active</SelectItem>
                <SelectItem value="false">Inactive</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => fetchCategories()}
              disabled={loading}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for Category Types */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          {tabConfig.map((tab) => {
            const stats = getTabStats(tab.value);
            return (
              <TabsTrigger key={tab.value} value={tab.value} className="flex items-center space-x-2">
                <tab.icon className="h-4 w-4" />
                <span className="hidden sm:inline">{tab.label}</span>
                <Badge variant="secondary" className="ml-2">
                  {stats.total}
                </Badge>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {tabConfig.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="space-y-4">
            {/* Categories Table for this tab */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {tab.label} ({filteredCategories.length})
                </CardTitle>
                <CardDescription>
                  {tab.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex items-center justify-center h-64">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : filteredCategories.length === 0 ? (
                  <div className="text-center py-8">
                    <tab.icon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No {tab.label.toLowerCase()} found
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {search ? 'Try adjusting your search terms.' : `Create your first ${tab.label.toLowerCase().slice(0, -1)} to get started.`}
                    </p>
                    {!search && (
                      <Button onClick={() => setCreateDialogOpen(true)}>
                        <Plus className="mr-2 h-4 w-4" />
                        Add {tab.label.slice(0, -1)}
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Category</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Relationships</TableHead>
                          <TableHead className="text-center">Order</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredCategories.map((category) => {
                          const typeConfig = getTypeConfig(category.type);
                          return (
                            <TableRow key={category._id}>
                              <TableCell>
                                <div className="flex items-center space-x-3">
                                  {category.icon && (
                                    <span className="text-lg">{category.icon}</span>
                                  )}
                                  <div>
                                    <div className="font-medium text-gray-900">{category.name}</div>
                                    {category.type === 'quiztimer' && category.duration && (
                                      <div className="text-xs text-gray-500">{category.duration} minutes</div>
                                    )}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge className={typeConfig.color}>
                                  <typeConfig.icon className="h-3 w-3 mr-1" />
                                  {typeConfig.label}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="space-y-1 text-xs">
                                  {category.boardCount > 0 && (
                                    <div className="flex items-center space-x-1">
                                      <FileText className="h-3 w-3" />
                                      <span>{category.boardCount} boards</span>
                                    </div>
                                  )}
                                  {category.subjectCount > 0 && (
                                    <div className="flex items-center space-x-1">
                                      <BookOpen className="h-3 w-3" />
                                      <span>{category.subjectCount} subjects</span>
                                    </div>
                                  )}
                                  {category.topicCount > 0 && (
                                    <div className="flex items-center space-x-1">
                                      <Target className="h-3 w-3" />
                                      <span>{category.topicCount} topics</span>
                                    </div>
                                  )}
                                  {category.boardCount === 0 && category.subjectCount === 0 && category.topicCount === 0 && (
                                    <span className="text-gray-400">No relationships</span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="text-center font-medium">
                                {category.order}
                              </TableCell>
                              <TableCell>
                                <Badge variant={category.isActive ? 'default' : 'secondary'}>
                                  {category.isActive ? 'Active' : 'Inactive'}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-sm text-gray-600">
                                {formatDate(category.createdAt)}
                              </TableCell>
                              <TableCell className="text-right">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                    <DropdownMenuItem onClick={() => handleEditCategory(category)}>
                                      <Edit className="mr-2 h-4 w-4" />
                                      Edit Category
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleCategoryAction(category._id, 'toggle-status')}>
                                      {category.isActive ? <EyeOff className="mr-2 h-4 w-4" /> : <Eye className="mr-2 h-4 w-4" />}
                                      {category.isActive ? 'Deactivate' : 'Activate'}
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem 
                                      className="text-red-600"
                                      onClick={() => handleDeleteCategory(category._id)}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>

      {/* Edit Category Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Category</DialogTitle>
            <DialogDescription>
              Update category information and relationships
            </DialogDescription>
          </DialogHeader>
          {selectedCategory && (
            <CategoryForm 
              data={editCategoryData}
              setData={setEditCategoryData}
              onSubmit={handleUpdateCategory}
              onCancel={() => setEditDialogOpen(false)}
              categories={categories}
              categoryTypes={categoryTypes}
              isEdit={true}
              selectedCategory={selectedCategory}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CategoryForm({ data, setData, onSubmit, onCancel, categories, categoryTypes, isEdit = false, selectedCategory = null }) {
  // Get categories by type for selection
  const getCategoriesByType = (type) => {
    return categories.filter(cat => 
      cat.type === type && 
      cat.isActive && 
      (!isEdit || cat._id !== selectedCategory?._id)
    );
  };

  // Handle array selection
  const handleArraySelection = (field, categoryId, checked) => {
    setData(prev => ({
      ...prev,
      [field]: checked 
        ? [...prev[field], categoryId]
        : prev[field].filter(id => id !== categoryId)
    }));
  };

  return (
    <div className="space-y-6 max-h-[70vh] overflow-y-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Category Name *</Label>
          <Input
            id="name"
            value={data.name}
            onChange={(e) => setData(prev => ({ ...prev, name: e.target.value }))}
            placeholder="Enter category name"
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="type">Category Type *</Label>
          <Select value={data.type} onValueChange={(value) => setData(prev => ({ ...prev, type: value }))}>
            <SelectTrigger>
              <SelectValue placeholder="Select category type" />
            </SelectTrigger>
            <SelectContent>
              {categoryTypes.map(type => (
                <SelectItem key={type.value} value={type.value}>
                  <div className="flex items-center space-x-2">
                    <type.icon className="h-4 w-4" />
                    <span>{type.label}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="icon">Icon (Optional)</Label>
          <Input
            id="icon"
            value={data.icon}
            onChange={(e) => setData(prev => ({ ...prev, icon: e.target.value }))}
            placeholder="📚 (emoji or icon)"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="order">Display Order</Label>
          <Input
            id="order"
            type="number"
            value={data.order}
            onChange={(e) => setData(prev => ({ ...prev, order: parseInt(e.target.value) || 0 }))}
            placeholder="0"
            min="0"
          />
        </div>
      </div>

      {data.type === 'quiztimer' && (
        <div className="space-y-2">
          <Label htmlFor="duration">Duration (Minutes) *</Label>
          <Input
            id="duration"
            type="number"
            value={data.duration}
            onChange={(e) => setData(prev => ({ ...prev, duration: e.target.value }))}
            placeholder="30"
            min="1"
            required
          />
        </div>
      )}

      {/* Board Selection for Exams */}
      {data.type === 'exam' && (
        <div className="space-y-3">
          <Label>Select Boards</Label>
          <div className="border rounded-lg p-3 max-h-32 overflow-y-auto">
            {getCategoriesByType('board').length > 0 ? (
              <div className="space-y-2">
                {getCategoriesByType('board').map(board => (
                  <div key={board._id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`board-${board._id}`}
                      checked={data.boardIds.includes(board._id)}
                      onCheckedChange={(checked) => handleArraySelection('boardIds', board._id, checked)}
                    />
                    <Label htmlFor={`board-${board._id}`} className="text-sm">
                      {board.name}
                    </Label>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No boards available</p>
            )}
          </div>
        </div>
      )}

      {/* Subject Selection for Exams */}
      {data.type === 'exam' && (
        <div className="space-y-3">
          <Label>Select Subjects</Label>
          <div className="border rounded-lg p-3 max-h-32 overflow-y-auto">
            {getCategoriesByType('subject').length > 0 ? (
              <div className="space-y-2">
                {getCategoriesByType('subject').map(subject => (
                  <div key={subject._id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`subject-${subject._id}`}
                      checked={data.subjectIds.includes(subject._id)}
                      onCheckedChange={(checked) => handleArraySelection('subjectIds', subject._id, checked)}
                    />
                    <Label htmlFor={`subject-${subject._id}`} className="text-sm">
                      {subject.name}
                    </Label>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No subjects available</p>
            )}
          </div>
        </div>
      )}

      {/* Topic Selection for Subjects */}
      {data.type === 'subject' && (
        <div className="space-y-3">
          <Label>Select Topics</Label>
          <div className="border rounded-lg p-3 max-h-32 overflow-y-auto">
            {getCategoriesByType('topic').length > 0 ? (
              <div className="space-y-2">
                {getCategoriesByType('topic').map(topic => (
                  <div key={topic._id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`topic-${topic._id}`}
                      checked={data.topicIds.includes(topic._id)}
                      onCheckedChange={(checked) => handleArraySelection('topicIds', topic._id, checked)}
                    />
                    <Label htmlFor={`topic-${topic._id}`} className="text-sm">
                      {topic.name}
                    </Label>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No topics available</p>
            )}
          </div>
        </div>
      )}

      {isEdit && selectedCategory && (
        <div className="border-t pt-4">
          <h4 className="font-medium mb-2">Category Information</h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>Type: {selectedCategory.type}</div>
            <div>Status: {selectedCategory.isActive ? 'Active' : 'Inactive'}</div>
            <div>Boards: {selectedCategory.boardCount || 0}</div>
            <div>Subjects: {selectedCategory.subjectCount || 0}</div>
            <div>Topics: {selectedCategory.topicCount || 0}</div>
            <div>Order: {selectedCategory.order || 0}</div>
          </div>
        </div>
      )}

      <div className="flex justify-end space-x-2 pt-4 border-t">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={onSubmit}>
          {isEdit ? 'Update' : 'Create'} Category
        </Button>
      </div>
    </div>
  );
} 