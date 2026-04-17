'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../../../components/ui/dialog';
import { Label } from '../../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import { 
  Plus,
  Search,
  RefreshCw,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  BookOpen,
  Brain,
  User,
  Clock,
  Target,
  Trophy,
  DollarSign,
  FileText,
  Play,
  Pause,
  Archive
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';

export default function QuizzesPage() {
  const { data: session } = useSession();
  
  // State
  const [quizzes, setQuizzes] = useState([]);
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
  const [selectedQuiz, setSelectedQuiz] = useState(null);

  // Form data
  const [newQuizData, setNewQuizData] = useState({
    title: '',
    type: 'custom_admin',
    categories: {
      exam: '',
      board: 'none',
      subject: '',
      topic: 'none',
      language: '',
      timer: ''
    },
    settings: {
      totalQuestions: 10,
      timeLimit: 30,
      difficulty: 'medium',
      passingScore: 60
    },
    pricing: {
      enrollmentPrice: 0,
      prizeAmount: 0,
      currency: 'INR'
    }
  });

  const [editQuizData, setEditQuizData] = useState({
    title: '',
    categories: {
      exam: '',
      board: '',
      subject: '',
      topic: '',
      language: '',
      timer: ''
    },
    settings: {
      totalQuestions: 10,
      timeLimit: 30,
      difficulty: 'medium',
      passingScore: 60
    },
    pricing: {
      enrollmentPrice: 0,
      prizeAmount: 0,
      currency: 'INR'
    }
  });

  // Quiz types configuration
  const quizTypes = [
    { value: 'ai_generated', label: 'AI Generated', icon: Brain, color: 'bg-purple-100 text-purple-800' },
    { value: 'custom_admin', label: 'Admin Created', icon: User, color: 'bg-blue-100 text-blue-800' },
    { value: 'custom_user', label: 'User Created', icon: User, color: 'bg-green-100 text-green-800' }
  ];

  // Tab configuration
  const tabConfig = [
    {
      value: 'all',
      label: 'All Quizzes',
      icon: BookOpen,
      types: ['ai_generated', 'custom_admin', 'custom_user'],
      description: 'View all quizzes across all types'
    },
    {
      value: 'ai_generated',
      label: 'AI Generated',
      icon: Brain,
      types: ['ai_generated'],
      description: 'AI-powered quizzes from image scans'
    },
    {
      value: 'admin_created',
      label: 'Admin Created',
      icon: User,
      types: ['custom_admin'],
      description: 'Manually created by administrators'
    },
    {
      value: 'drafts',
      label: 'Drafts',
      icon: FileText,
      status: 'draft',
      description: 'Draft quizzes not yet published'
    }
  ];

  // Helper function to make authenticated API requests
  const makeAuthenticatedRequest = async (url, options = {}) => {
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    const response = await fetch(url, defaultOptions);
    
    if (response.status === 401) {
      throw new Error('Unauthorized');
    }

    return response;
  };

  // Get filtered quizzes for current tab
  const getFilteredQuizzes = () => {
    const currentTabConfig = tabConfig.find(tab => tab.value === activeTab);
    if (!currentTabConfig) return quizzes;
    
    if (activeTab === 'all') return quizzes;
    if (activeTab === 'drafts') return quizzes.filter(quiz => quiz.status === 'draft');
    
    return quizzes.filter(quiz => 
      currentTabConfig.types.includes(quiz.type)
    );
  };

  // Get tab stats
  const getTabStats = (tabValue) => {
    const tabConfigItem = tabConfig.find(tab => tab.value === tabValue);
    if (!tabConfigItem) return { total: 0, active: 0 };

    if (tabValue === 'all') {
      return {
        total: summary.totalQuizzes || 0,
        active: summary.activeQuizzes || 0
      };
    }

    if (tabValue === 'drafts') {
      return {
        total: summary.draftQuizzes || 0,
        active: summary.draftQuizzes || 0
      };
    }

    const tabQuizzes = quizzes.filter(quiz => 
      tabConfigItem.types.includes(quiz.type)
    );
    
    return {
      total: tabQuizzes.length,
      active: tabQuizzes.filter(quiz => quiz.isActive && quiz.status === 'active').length
    };
  };

  // Fetch categories for dropdowns
  const fetchCategories = async () => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/categories?limit=1000');
      const data = await response.json();
      if (data.success) {
        setCategories(data.data.categories);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  // Fetch quizzes
  const fetchQuizzes = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        search,
        status: statusFilter,
        type: activeTab === 'all' ? 'all' : (activeTab === 'drafts' ? 'all' : activeTab)
      });

      const response = await makeAuthenticatedRequest(`/api/admin/quizzes?${params}`);
      const data = await response.json();

      if (data.success) {
        setQuizzes(data.data.quizzes);
        setPagination(data.data.pagination);
        setSummary(data.data.summary);
      }
    } catch (error) {
      console.error('Error fetching quizzes:', error);
    } finally {
      setLoading(false);
    }
  };

  // Create quiz
  const handleCreateQuiz = async () => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/quizzes', {
        method: 'POST',
        body: JSON.stringify(newQuizData)
      });

      const result = await response.json();
      if (result.success) {
        setCreateDialogOpen(false);
        setNewQuizData({
          title: '',
          type: 'custom_admin',
          categories: { exam: '', board: 'none', subject: '', topic: 'none', language: '', timer: '' },
          settings: { totalQuestions: 10, timeLimit: 30, difficulty: 'medium', passingScore: 60 },
          pricing: { enrollmentPrice: 0, prizeAmount: 0, currency: 'INR' }
        });
        fetchQuizzes();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error creating quiz:', error);
      alert('Failed to create quiz');
    }
  };

  // Edit quiz
  const handleEditQuiz = (quiz) => {
    setSelectedQuiz(quiz);
    setEditQuizData({
      title: quiz.title,
      categories: {
        exam: quiz.categories?.exam?._id || '',
        board: quiz.categories?.board?._id || 'none',
        subject: quiz.categories?.subject?._id || '',
        topic: quiz.categories?.topic?._id || 'none',
        language: quiz.categories?.language?._id || '',
        timer: quiz.categories?.timer?._id || ''
      },
      settings: quiz.settings,
      pricing: quiz.pricing
    });
    setEditDialogOpen(true);
  };

  // Update quiz
  const handleUpdateQuiz = async () => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/quizzes', {
        method: 'PATCH',
        body: JSON.stringify({
          quizId: selectedQuiz._id,
          action: 'update-details',
          data: editQuizData
        })
      });

      const result = await response.json();
      if (result.success) {
        setEditDialogOpen(false);
        setSelectedQuiz(null);
        fetchQuizzes();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error updating quiz:', error);
      alert('Failed to update quiz');
    }
  };

  // Quiz action handler
  const handleQuizAction = async (quizId, action, data = {}) => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/quizzes', {
        method: 'PATCH',
        body: JSON.stringify({ quizId, action, data })
      });

      const result = await response.json();
      if (result.success) {
        fetchQuizzes();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error updating quiz:', error);
      alert('Failed to update quiz');
    }
  };

  // Delete quiz
  const handleDeleteQuiz = async (quizId) => {
    if (!confirm('Are you sure you want to delete this quiz? This action cannot be undone.')) return;

    try {
      const response = await makeAuthenticatedRequest(`/api/admin/quizzes?id=${quizId}`, {
        method: 'DELETE'
      });

      const result = await response.json();
      if (result.success) {
        fetchQuizzes();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error deleting quiz:', error);
      alert('Failed to delete quiz');
    }
  };

  // Get type configuration
  const getTypeConfig = (type) => {
    return quizTypes.find(t => t.value === type) || quizTypes[0];
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  // Get categories by type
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
  }, []);

  useEffect(() => {
    fetchQuizzes();
  }, [page, search, statusFilter, activeTab]);

  // Filter quizzes for current tab
  const filteredQuizzes = getFilteredQuizzes();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Quizzes</h1>
          <p className="text-gray-600 mt-1">
            Manage quiz content and settings
          </p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Quiz
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Quiz</DialogTitle>
              <DialogDescription>
                Create a new quiz with categories and settings
              </DialogDescription>
            </DialogHeader>
            <QuizForm 
              data={newQuizData}
              setData={setNewQuizData}
              onSubmit={handleCreateQuiz}
              onCancel={() => setCreateDialogOpen(false)}
              categories={categories}
              quizTypes={quizTypes}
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
                <p className="text-sm text-gray-600 font-medium">Total Quizzes</p>
                <p className="text-2xl font-bold text-gray-900">{summary.totalQuizzes || 0}</p>
              </div>
              <BookOpen className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Active Quizzes</p>
                <p className="text-2xl font-bold text-gray-900">{summary.activeQuizzes || 0}</p>
              </div>
              <Play className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Draft Quizzes</p>
                <p className="text-2xl font-bold text-gray-900">{summary.draftQuizzes || 0}</p>
              </div>
              <FileText className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Avg Questions</p>
                <p className="text-2xl font-bold text-gray-900">{Math.round(summary.avgQuestions || 0)}</p>
              </div>
              <Target className="h-8 w-8 text-purple-600" />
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
                placeholder="Search quizzes..."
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
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => fetchQuizzes()}
              disabled={loading}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for Quiz Types */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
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
            {/* Quizzes Table for this tab */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {tab.label} ({filteredQuizzes.length})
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
                ) : filteredQuizzes.length === 0 ? (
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
                        Create Quiz
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Quiz</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Categories</TableHead>
                          <TableHead className="text-center">Questions</TableHead>
                          <TableHead className="text-center">Settings</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredQuizzes.map((quiz) => {
                          const typeConfig = getTypeConfig(quiz.type);
                          return (
                            <TableRow key={quiz._id}>
                              <TableCell>
                                <div>
                                  <div className="font-medium text-gray-900">{quiz.title}</div>
                                  <div className="text-sm text-gray-500">
                                    by {quiz.createdBy?.name || 'Unknown'}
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
                                  {quiz.categories?.exam && (
                                    <div>{quiz.categories.exam.name}</div>
                                  )}
                                  {quiz.categories?.subject && (
                                    <div>{quiz.categories.subject.name}</div>
                                  )}
                                  {quiz.categories?.topic && (
                                    <div className="text-gray-500">{quiz.categories.topic.name}</div>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="text-center">
                                <div className="text-sm">
                                  <div className="font-medium">{quiz.questionCount || 0}</div>
                                  <div className="text-gray-500">
                                    ({quiz.activeQuestionCount || 0} active)
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="text-center">
                                <div className="text-xs space-y-1">
                                  <div><Clock className="h-3 w-3 inline mr-1" />{quiz.settings?.timeLimit}m</div>
                                  <div><Target className="h-3 w-3 inline mr-1" />{quiz.settings?.difficulty}</div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge 
                                  variant={
                                    quiz.status === 'active' && quiz.isActive ? 'default' : 
                                    quiz.status === 'draft' ? 'secondary' : 'outline'
                                  }
                                >
                                  {quiz.status === 'active' && quiz.isActive ? 'Active' : 
                                   quiz.status === 'draft' ? 'Draft' : 
                                   quiz.status === 'archived' ? 'Archived' : 'Inactive'}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-sm text-gray-600">
                                {formatDate(quiz.createdAt)}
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
                                    <DropdownMenuItem onClick={() => handleEditQuiz(quiz)}>
                                      <Edit className="mr-2 h-4 w-4" />
                                      Edit Quiz
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleQuizAction(quiz._id, 'toggle-status')}>
                                      {quiz.isActive ? <EyeOff className="mr-2 h-4 w-4" /> : <Eye className="mr-2 h-4 w-4" />}
                                      {quiz.isActive ? 'Deactivate' : 'Activate'}
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    {quiz.status === 'draft' && (
                                      <DropdownMenuItem onClick={() => handleQuizAction(quiz._id, 'change-status', { status: 'active' })}>
                                        <Play className="mr-2 h-4 w-4" />
                                        Publish Quiz
                                      </DropdownMenuItem>
                                    )}
                                    {quiz.status === 'active' && (
                                      <DropdownMenuItem onClick={() => handleQuizAction(quiz._id, 'change-status', { status: 'archived' })}>
                                        <Archive className="mr-2 h-4 w-4" />
                                        Archive Quiz
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem 
                                      className="text-red-600"
                                      onClick={() => handleDeleteQuiz(quiz._id)}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      Delete Quiz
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

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4">
                    <div className="text-sm text-gray-600">
                      Page {pagination.currentPage} of {pagination.totalPages}
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={!pagination.hasPrev}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => p + 1)}
                        disabled={!pagination.hasNext}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>

      {/* Edit Quiz Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Quiz</DialogTitle>
            <DialogDescription>
              Update quiz information and settings
            </DialogDescription>
          </DialogHeader>
          {selectedQuiz && (
            <QuizForm 
              data={editQuizData}
              setData={setEditQuizData}
              onSubmit={handleUpdateQuiz}
              onCancel={() => setEditDialogOpen(false)}
              categories={categories}
              quizTypes={quizTypes}
              isEdit={true}
              selectedQuiz={selectedQuiz}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function QuizForm({ data, setData, onSubmit, onCancel, categories, quizTypes, isEdit = false, selectedQuiz = null }) {
  // Get categories by type
  const getCategoriesByType = (type) => {
    return categories.filter(cat => cat.type === type && cat.isActive);
  };

  return (
    <div className="space-y-6 max-h-[70vh] overflow-y-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="title">Quiz Title *</Label>
          <Input
            id="title"
            value={data.title}
            onChange={(e) => setData(prev => ({ ...prev, title: e.target.value }))}
            placeholder="Enter quiz title"
            required
          />
        </div>

        {!isEdit && (
          <div className="space-y-2">
            <Label htmlFor="type">Quiz Type *</Label>
            <Select value={data.type} onValueChange={(value) => setData(prev => ({ ...prev, type: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="Select quiz type" />
              </SelectTrigger>
              <SelectContent>
                {quizTypes.map(type => (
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
        )}
      </div>

      {/* Categories */}
      <div className="space-y-4">
        <h4 className="font-medium">Categories</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Exam *</Label>
            <Select 
              value={data.categories.exam} 
              onValueChange={(value) => setData(prev => ({ 
                ...prev, 
                categories: { ...prev.categories, exam: value } 
              }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select exam" />
              </SelectTrigger>
              <SelectContent>
                {getCategoriesByType('exam').map(cat => (
                  <SelectItem key={cat._id} value={cat._id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Subject *</Label>
            <Select 
              value={data.categories.subject} 
              onValueChange={(value) => setData(prev => ({ 
                ...prev, 
                categories: { ...prev.categories, subject: value } 
              }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select subject" />
              </SelectTrigger>
              <SelectContent>
                {getCategoriesByType('subject').map(cat => (
                  <SelectItem key={cat._id} value={cat._id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Board</Label>
            <Select 
              value={data.categories.board} 
              onValueChange={(value) => setData(prev => ({ 
                ...prev, 
                categories: { ...prev.categories, board: value } 
              }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select board (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Board</SelectItem>
                {getCategoriesByType('board').map(cat => (
                  <SelectItem key={cat._id} value={cat._id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Topic</Label>
            <Select 
              value={data.categories.topic} 
              onValueChange={(value) => setData(prev => ({ 
                ...prev, 
                categories: { ...prev.categories, topic: value } 
              }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select topic (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Topic</SelectItem>
                {getCategoriesByType('topic').map(cat => (
                  <SelectItem key={cat._id} value={cat._id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Language *</Label>
            <Select 
              value={data.categories.language} 
              onValueChange={(value) => setData(prev => ({ 
                ...prev, 
                categories: { ...prev.categories, language: value } 
              }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                {getCategoriesByType('language').map(cat => (
                  <SelectItem key={cat._id} value={cat._id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Timer *</Label>
            <Select 
              value={data.categories.timer} 
              onValueChange={(value) => setData(prev => ({ 
                ...prev, 
                categories: { ...prev.categories, timer: value } 
              }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select timer" />
              </SelectTrigger>
              <SelectContent>
                {getCategoriesByType('quiztimer').map(cat => (
                  <SelectItem key={cat._id} value={cat._id}>
                    {cat.name} ({cat.duration}m)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Settings */}
      <div className="space-y-4">
        <h4 className="font-medium">Quiz Settings</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Total Questions</Label>
            <Input
              type="number"
              value={data.settings.totalQuestions}
              onChange={(e) => setData(prev => ({ 
                ...prev, 
                settings: { ...prev.settings, totalQuestions: parseInt(e.target.value) || 10 } 
              }))}
              min="1"
            />
          </div>

          <div className="space-y-2">
            <Label>Time Limit (minutes)</Label>
            <Input
              type="number"
              value={data.settings.timeLimit}
              onChange={(e) => setData(prev => ({ 
                ...prev, 
                settings: { ...prev.settings, timeLimit: parseInt(e.target.value) || 30 } 
              }))}
              min="1"
            />
          </div>

          <div className="space-y-2">
            <Label>Difficulty</Label>
            <Select 
              value={data.settings.difficulty} 
              onValueChange={(value) => setData(prev => ({ 
                ...prev, 
                settings: { ...prev.settings, difficulty: value } 
              }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="easy">Easy</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="hard">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Passing Score (%)</Label>
            <Input
              type="number"
              value={data.settings.passingScore}
              onChange={(e) => setData(prev => ({ 
                ...prev, 
                settings: { ...prev.settings, passingScore: parseInt(e.target.value) || 60 } 
              }))}
              min="0"
              max="100"
            />
          </div>
        </div>
      </div>

      {/* Pricing */}
      <div className="space-y-4">
        <h4 className="font-medium">Pricing (Optional)</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Enrollment Price</Label>
            <Input
              type="number"
              value={data.pricing.enrollmentPrice}
              onChange={(e) => setData(prev => ({ 
                ...prev, 
                pricing: { ...prev.pricing, enrollmentPrice: parseInt(e.target.value) || 0 } 
              }))}
              min="0"
            />
          </div>

          <div className="space-y-2">
            <Label>Prize Amount</Label>
            <Input
              type="number"
              value={data.pricing.prizeAmount}
              onChange={(e) => setData(prev => ({ 
                ...prev, 
                pricing: { ...prev.pricing, prizeAmount: parseInt(e.target.value) || 0 } 
              }))}
              min="0"
            />
          </div>
        </div>
      </div>

      {isEdit && selectedQuiz && (
        <div className="border-t pt-4">
          <h4 className="font-medium mb-2">Quiz Information</h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>Type: {selectedQuiz.type}</div>
            <div>Status: {selectedQuiz.status}</div>
            <div>Questions: {selectedQuiz.questionCount || 0}</div>
            <div>Active Questions: {selectedQuiz.activeQuestionCount || 0}</div>
          </div>
        </div>
      )}

      <div className="flex justify-end space-x-2 pt-4 border-t">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={onSubmit}>
          {isEdit ? 'Update' : 'Create'} Quiz
        </Button>
      </div>
    </div>
  );
} 