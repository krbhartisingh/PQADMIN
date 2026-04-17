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
import { Textarea } from '../../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import { Checkbox } from '../../../components/ui/checkbox';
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
  HelpCircle,
  CheckCircle,
  XCircle,
  Clock,
  Target,
  Award,
  ArrowUpDown,
  BookOpen,
  User
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';

export default function QuestionsPage() {
  const { data: session } = useSession();
  
  // State
  const [questions, setQuestions] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [summary, setSummary] = useState({});
  
  // Filters
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [quizFilter, setQuizFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState(null);

  // Form data
  const [newQuestionData, setNewQuestionData] = useState({
    quizId: '',
    questionText: '',
    questionType: 'mcq',
    options: [
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false }
    ],
    correctAnswer: {
      text: '',
      explanation: ''
    },
    difficulty: 'medium',
    points: 1,
    timeToSolve: 60,
    order: 0
  });

  const [editQuestionData, setEditQuestionData] = useState({
    questionText: '',
    questionType: 'mcq',
    options: [
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false }
    ],
    correctAnswer: {
      text: '',
      explanation: ''
    },
    difficulty: 'medium',
    points: 1,
    timeToSolve: 60,
    order: 0
  });

  // Question types configuration
  const questionTypes = [
    { value: 'mcq', label: 'Multiple Choice', icon: CheckCircle, color: 'bg-blue-100 text-blue-800' },
    { value: 'true_false', label: 'True/False', icon: XCircle, color: 'bg-green-100 text-green-800' },
    { value: 'fill_blank', label: 'Fill in Blanks', icon: Edit, color: 'bg-orange-100 text-orange-800' }
  ];

  // Difficulty levels
  const difficultyLevels = [
    { value: 'easy', label: 'Easy', color: 'bg-green-100 text-green-800' },
    { value: 'medium', label: 'Medium', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'hard', label: 'Hard', color: 'bg-red-100 text-red-800' }
  ];

  // Tab configuration
  const tabConfig = [
    {
      value: 'all',
      label: 'All Questions',
      icon: HelpCircle,
      description: 'View all questions across all quizzes'
    },
    {
      value: 'mcq',
      label: 'Multiple Choice',
      icon: CheckCircle,
      description: 'Multiple choice questions'
    },
    {
      value: 'true_false',
      label: 'True/False',
      icon: XCircle,
      description: 'True or false questions'
    },
    {
      value: 'fill_blank',
      label: 'Fill Blanks',
      icon: Edit,
      description: 'Fill in the blank questions'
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

  // Get filtered questions for current tab
  const getFilteredQuestions = () => {
    if (activeTab === 'all') return questions;
    return questions.filter(question => question.questionType === activeTab);
  };

  // Get tab stats
  const getTabStats = (tabValue) => {
    if (tabValue === 'all') {
      return {
        total: summary.totalQuestions || 0,
        active: summary.activeQuestions || 0
      };
    }

    const tabQuestions = questions.filter(question => question.questionType === tabValue);
    
    return {
      total: tabQuestions.length,
      active: tabQuestions.filter(question => question.isActive).length
    };
  };

  // Fetch quizzes for dropdowns
  const fetchQuizzes = async () => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/quizzes?limit=1000');
      const data = await response.json();
      if (data.success) {
        setQuizzes(data.data.quizzes);
      }
    } catch (error) {
      console.error('Error fetching quizzes:', error);
    }
  };

  // Fetch questions
  const fetchQuestions = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        search,
        quizId: quizFilter === 'all' ? '' : quizFilter,
        difficulty: difficultyFilter,
        questionType: typeFilter,
        isActive: statusFilter
      });

      const response = await makeAuthenticatedRequest(`/api/admin/questions?${params}`);
      const data = await response.json();

      if (data.success) {
        setQuestions(data.data.questions);
        setPagination(data.data.pagination);
        setSummary(data.data.summary);
      }
    } catch (error) {
      console.error('Error fetching questions:', error);
    } finally {
      setLoading(false);
    }
  };

  // Create question
  const handleCreateQuestion = async () => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/questions', {
        method: 'POST',
        body: JSON.stringify(newQuestionData)
      });

      const result = await response.json();
      if (result.success) {
        setCreateDialogOpen(false);
        setNewQuestionData({
          quizId: '',
          questionText: '',
          questionType: 'mcq',
          options: [
            { text: '', isCorrect: false },
            { text: '', isCorrect: false },
            { text: '', isCorrect: false },
            { text: '', isCorrect: false }
          ],
          correctAnswer: { text: '', explanation: '' },
          difficulty: 'medium',
          points: 1,
          timeToSolve: 60,
          order: 0
        });
        fetchQuestions();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error creating question:', error);
      alert('Failed to create question');
    }
  };

  // Edit question
  const handleEditQuestion = (question) => {
    setSelectedQuestion(question);
    setEditQuestionData({
      questionText: question.questionText,
      questionType: question.questionType,
      options: question.options.length > 0 ? question.options : [
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false }
      ],
      correctAnswer: question.correctAnswer || { text: '', explanation: '' },
      difficulty: question.difficulty,
      points: question.points,
      timeToSolve: question.timeToSolve,
      order: question.order
    });
    setEditDialogOpen(true);
  };

  // Update question
  const handleUpdateQuestion = async () => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/questions', {
        method: 'PATCH',
        body: JSON.stringify({
          questionId: selectedQuestion._id,
          action: 'update-details',
          data: editQuestionData
        })
      });

      const result = await response.json();
      if (result.success) {
        setEditDialogOpen(false);
        setSelectedQuestion(null);
        fetchQuestions();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error updating question:', error);
      alert('Failed to update question');
    }
  };

  // Question action handler
  const handleQuestionAction = async (questionId, action, data = {}) => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/questions', {
        method: 'PATCH',
        body: JSON.stringify({ questionId, action, data })
      });

      const result = await response.json();
      if (result.success) {
        fetchQuestions();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error updating question:', error);
      alert('Failed to update question');
    }
  };

  // Delete question
  const handleDeleteQuestion = async (questionId) => {
    if (!confirm('Are you sure you want to delete this question? This action cannot be undone.')) return;

    try {
      const response = await makeAuthenticatedRequest(`/api/admin/questions?id=${questionId}`, {
        method: 'DELETE'
      });

      const result = await response.json();
      if (result.success) {
        fetchQuestions();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error deleting question:', error);
      alert('Failed to delete question');
    }
  };

  // Get type configuration
  const getTypeConfig = (type) => {
    return questionTypes.find(t => t.value === type) || questionTypes[0];
  };

  // Get difficulty configuration
  const getDifficultyConfig = (difficulty) => {
    return difficultyLevels.find(d => d.value === difficulty) || difficultyLevels[1];
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  // Reset to first page when tab changes
  const handleTabChange = (value) => {
    setActiveTab(value);
    setPage(1);
  };

  useEffect(() => {
    fetchQuizzes();
  }, []);

  useEffect(() => {
    fetchQuestions();
  }, [page, search, quizFilter, difficultyFilter, typeFilter, statusFilter, activeTab]);

  // Filter questions for current tab
  const filteredQuestions = getFilteredQuestions();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Questions</h1>
          <p className="text-gray-600 mt-1">
            Manage quiz questions and content
          </p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Question
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl">
            <DialogHeader>
              <DialogTitle>Create New Question</DialogTitle>
              <DialogDescription>
                Add a new question to a quiz
              </DialogDescription>
            </DialogHeader>
            <QuestionForm 
              data={newQuestionData}
              setData={setNewQuestionData}
              onSubmit={handleCreateQuestion}
              onCancel={() => setCreateDialogOpen(false)}
              quizzes={quizzes}
              questionTypes={questionTypes}
              difficultyLevels={difficultyLevels}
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
                <p className="text-sm text-gray-600 font-medium">Total Questions</p>
                <p className="text-2xl font-bold text-gray-900">{summary.totalQuestions || 0}</p>
              </div>
              <HelpCircle className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Active Questions</p>
                <p className="text-2xl font-bold text-gray-900">{summary.activeQuestions || 0}</p>
              </div>
              <Eye className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Avg Points</p>
                <p className="text-2xl font-bold text-gray-900">{Math.round(summary.avgPoints || 0)}</p>
              </div>
              <Award className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Avg Time</p>
                <p className="text-2xl font-bold text-gray-900">{Math.round(summary.avgTimeToSolve || 0)}s</p>
              </div>
              <Clock className="h-8 w-8 text-orange-600" />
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
                placeholder="Search questions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={quizFilter} onValueChange={setQuizFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filter by quiz" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Quizzes</SelectItem>
                {quizzes.map(quiz => (
                  <SelectItem key={quiz._id} value={quiz._id}>
                    {quiz.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Difficulty" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="easy">Easy</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="hard">Hard</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="true">Active</SelectItem>
                <SelectItem value="false">Inactive</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => fetchQuestions()}
              disabled={loading}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for Question Types */}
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
            {/* Questions Table for this tab */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {tab.label} ({filteredQuestions.length})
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
                ) : filteredQuestions.length === 0 ? (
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
                        Add Question
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Question</TableHead>
                          <TableHead>Quiz</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Difficulty</TableHead>
                          <TableHead className="text-center">Points</TableHead>
                          <TableHead className="text-center">Time</TableHead>
                          <TableHead className="text-center">Order</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredQuestions.map((question) => {
                          const typeConfig = getTypeConfig(question.questionType);
                          const difficultyConfig = getDifficultyConfig(question.difficulty);
                          return (
                            <TableRow key={question._id}>
                              <TableCell>
                                <div className="max-w-md">
                                  <div className="font-medium text-gray-900 truncate">
                                    {question.questionText}
                                  </div>
                                  {question.questionType === 'mcq' && (
                                    <div className="text-xs text-gray-500 mt-1">
                                      {question.options?.length || 0} options
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  <div className="font-medium">{question.quizId?.title || 'Unknown'}</div>
                                  <div className="text-gray-500">{question.quizId?.type || 'N/A'}</div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge className={typeConfig.color}>
                                  <typeConfig.icon className="h-3 w-3 mr-1" />
                                  {typeConfig.label}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Badge className={difficultyConfig.color}>
                                  {difficultyConfig.label}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-center font-medium">
                                {question.points}
                              </TableCell>
                              <TableCell className="text-center">
                                <div className="text-sm">
                                  <Clock className="h-3 w-3 inline mr-1" />
                                  {question.timeToSolve}s
                                </div>
                              </TableCell>
                              <TableCell className="text-center font-medium">
                                {question.order}
                              </TableCell>
                              <TableCell>
                                <Badge variant={question.isActive ? 'default' : 'secondary'}>
                                  {question.isActive ? 'Active' : 'Inactive'}
                                </Badge>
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
                                    <DropdownMenuItem onClick={() => handleEditQuestion(question)}>
                                      <Edit className="mr-2 h-4 w-4" />
                                      Edit Question
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleQuestionAction(question._id, 'toggle-status')}>
                                      {question.isActive ? <EyeOff className="mr-2 h-4 w-4" /> : <Eye className="mr-2 h-4 w-4" />}
                                      {question.isActive ? 'Deactivate' : 'Activate'}
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem 
                                      className="text-red-600"
                                      onClick={() => handleDeleteQuestion(question._id)}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      Delete Question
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

      {/* Edit Question Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Edit Question</DialogTitle>
            <DialogDescription>
              Update question content and settings
            </DialogDescription>
          </DialogHeader>
          {selectedQuestion && (
            <QuestionForm 
              data={editQuestionData}
              setData={setEditQuestionData}
              onSubmit={handleUpdateQuestion}
              onCancel={() => setEditDialogOpen(false)}
              quizzes={quizzes}
              questionTypes={questionTypes}
              difficultyLevels={difficultyLevels}
              isEdit={true}
              selectedQuestion={selectedQuestion}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function QuestionForm({ data, setData, onSubmit, onCancel, quizzes, questionTypes, difficultyLevels, isEdit = false, selectedQuestion = null }) {
  // Handle option changes
  const handleOptionChange = (index, field, value) => {
    const newOptions = [...data.options];
    newOptions[index] = { ...newOptions[index], [field]: value };
    setData(prev => ({ ...prev, options: newOptions }));
  };

  // Add new option
  const addOption = () => {
    setData(prev => ({
      ...prev,
      options: [...prev.options, { text: '', isCorrect: false }]
    }));
  };

  // Remove option
  const removeOption = (index) => {
    if (data.options.length > 2) {
      const newOptions = data.options.filter((_, i) => i !== index);
      setData(prev => ({ ...prev, options: newOptions }));
    }
  };

  return (
    <div className="space-y-6 max-h-[70vh] overflow-y-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {!isEdit && (
          <div className="space-y-2">
            <Label>Quiz *</Label>
            <Select 
              value={data.quizId} 
              onValueChange={(value) => setData(prev => ({ ...prev, quizId: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select quiz" />
              </SelectTrigger>
              <SelectContent>
                {quizzes.map(quiz => (
                  <SelectItem key={quiz._id} value={quiz._id}>
                    {quiz.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="space-y-2">
          <Label>Question Type *</Label>
          <Select 
            value={data.questionType} 
            onValueChange={(value) => setData(prev => ({ ...prev, questionType: value }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              {questionTypes.map(type => (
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
          <Label>Difficulty</Label>
          <Select 
            value={data.difficulty} 
            onValueChange={(value) => setData(prev => ({ ...prev, difficulty: value }))}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {difficultyLevels.map(level => (
                <SelectItem key={level.value} value={level.value}>
                  {level.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Points</Label>
          <Input
            type="number"
            value={data.points}
            onChange={(e) => setData(prev => ({ ...prev, points: parseInt(e.target.value) || 1 }))}
            min="1"
          />
        </div>

        <div className="space-y-2">
          <Label>Time to Solve (seconds)</Label>
          <Input
            type="number"
            value={data.timeToSolve}
            onChange={(e) => setData(prev => ({ ...prev, timeToSolve: parseInt(e.target.value) || 60 }))}
            min="10"
          />
        </div>

        <div className="space-y-2">
          <Label>Order</Label>
          <Input
            type="number"
            value={data.order}
            onChange={(e) => setData(prev => ({ ...prev, order: parseInt(e.target.value) || 0 }))}
            min="0"
          />
        </div>
      </div>

      {/* Question Text */}
      <div className="space-y-2">
        <Label>Question Text *</Label>
        <Textarea
          value={data.questionText}
          onChange={(e) => setData(prev => ({ ...prev, questionText: e.target.value }))}
          placeholder="Enter your question here..."
          rows={3}
          required
        />
      </div>

      {/* MCQ Options */}
      {data.questionType === 'mcq' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>Options *</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addOption}
            >
              <Plus className="h-4 w-4 mr-1" />
              Add Option
            </Button>
          </div>
          
          <div className="space-y-3">
            {data.options.map((option, index) => (
              <div key={index} className="flex items-center space-x-3 p-3 border rounded-lg">
                <Checkbox
                  checked={option.isCorrect}
                  onCheckedChange={(checked) => handleOptionChange(index, 'isCorrect', checked)}
                />
                <Input
                  value={option.text}
                  onChange={(e) => handleOptionChange(index, 'text', e.target.value)}
                  placeholder={`Option ${index + 1}`}
                  className="flex-1"
                />
                {data.options.length > 2 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeOption(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Correct Answer and Explanation */}
      <div className="space-y-4">
        <h4 className="font-medium">Answer Details</h4>
        <div className="grid grid-cols-1 gap-4">
          <div className="space-y-2">
            <Label>Correct Answer</Label>
            <Input
              value={data.correctAnswer.text}
              onChange={(e) => setData(prev => ({ 
                ...prev, 
                correctAnswer: { ...prev.correctAnswer, text: e.target.value } 
              }))}
              placeholder="Brief correct answer"
            />
          </div>
          
          <div className="space-y-2">
            <Label>Explanation (Optional)</Label>
            <Textarea
              value={data.correctAnswer.explanation}
              onChange={(e) => setData(prev => ({ 
                ...prev, 
                correctAnswer: { ...prev.correctAnswer, explanation: e.target.value } 
              }))}
              placeholder="Explain why this is the correct answer..."
              rows={2}
            />
          </div>
        </div>
      </div>

      {isEdit && selectedQuestion && (
        <div className="border-t pt-4">
          <h4 className="font-medium mb-2">Question Information</h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>Quiz: {selectedQuestion.quizId?.title || 'Unknown'}</div>
            <div>Type: {selectedQuestion.questionType}</div>
            <div>Created: {formatDate(selectedQuestion.createdAt)}</div>
            <div>Status: {selectedQuestion.isActive ? 'Active' : 'Inactive'}</div>
          </div>
        </div>
      )}

      <div className="flex justify-end space-x-2 pt-4 border-t">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={onSubmit}>
          {isEdit ? 'Update' : 'Create'} Question
        </Button>
      </div>
    </div>
  );
} 