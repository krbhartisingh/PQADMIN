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
import { Progress } from '../../../components/ui/progress';
import { 
  Search,
  RefreshCw,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Loader2,
  Trophy,
  Clock,
  Target,
  Users,
  CheckCircle,
  XCircle,
  Pause,
  Play,
  Calendar,
  TrendingUp
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';

export default function QuizAttemptsPage() {
  const { data: session } = useSession();
  
  // State
  const [attempts, setAttempts] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [summary, setSummary] = useState({});
  
  // Filters
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [quizFilter, setQuizFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  // Dialog states
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedAttempt, setSelectedAttempt] = useState(null);

  // Attempt statuses configuration
  const attemptStatuses = [
    { value: 'in_progress', label: 'In Progress', icon: Play, color: 'bg-blue-100 text-blue-800' },
    { value: 'completed', label: 'Completed', icon: CheckCircle, color: 'bg-green-100 text-green-800' },
    { value: 'abandoned', label: 'Abandoned', icon: XCircle, color: 'bg-red-100 text-red-800' },
    { value: 'paused', label: 'Paused', icon: Pause, color: 'bg-yellow-100 text-yellow-800' }
  ];

  // Tab configuration
  const tabConfig = [
    {
      value: 'all',
      label: 'All Attempts',
      icon: Trophy,
      description: 'View all quiz attempts'
    },
    {
      value: 'completed',
      label: 'Completed',
      icon: CheckCircle,
      description: 'Successfully completed attempts'
    },
    {
      value: 'in_progress',
      label: 'In Progress',
      icon: Play,
      description: 'Currently active attempts'
    },
    {
      value: 'abandoned',
      label: 'Abandoned',
      icon: XCircle,
      description: 'Incomplete or abandoned attempts'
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

  // Get filtered attempts for current tab
  const getFilteredAttempts = () => {
    if (activeTab === 'all') return attempts;
    return attempts.filter(attempt => attempt.status === activeTab);
  };

  // Get tab stats
  const getTabStats = (tabValue) => {
    if (tabValue === 'all') {
      return {
        total: summary.totalAttempts || 0,
        active: summary.completedAttempts || 0
      };
    }

    const statusCount = summary.statusCounts?.[tabValue] || 0;
    
    return {
      total: statusCount,
      active: statusCount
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

  // Fetch quiz attempts
  const fetchAttempts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        search,
        quizId: quizFilter === 'all' ? '' : quizFilter,
        status: statusFilter
      });

      const response = await makeAuthenticatedRequest(`/api/admin/quiz-attempts?${params}`);
      const data = await response.json();

      if (data.success) {
        setAttempts(data.data.attempts);
        setPagination(data.data.pagination);
        setSummary(data.data.summary);
      }
    } catch (error) {
      console.error('Error fetching quiz attempts:', error);
    } finally {
      setLoading(false);
    }
  };

  // View attempt details
  const handleViewAttempt = (attempt) => {
    setSelectedAttempt(attempt);
    setViewDialogOpen(true);
  };

  // Attempt action handler
  const handleAttemptAction = async (attemptId, action, data = {}) => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/quiz-attempts', {
        method: 'PATCH',
        body: JSON.stringify({ attemptId, action, data })
      });

      const result = await response.json();
      if (result.success) {
        fetchAttempts();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error updating quiz attempt:', error);
      alert('Failed to update quiz attempt');
    }
  };

  // Delete attempt
  const handleDeleteAttempt = async (attemptId) => {
    if (!confirm('Are you sure you want to delete this quiz attempt? This action cannot be undone.')) return;

    try {
      const response = await makeAuthenticatedRequest(`/api/admin/quiz-attempts?id=${attemptId}`, {
        method: 'DELETE'
      });

      const result = await response.json();
      if (result.success) {
        fetchAttempts();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error deleting quiz attempt:', error);
      alert('Failed to delete quiz attempt');
    }
  };

  // Get status configuration
  const getStatusConfig = (status) => {
    return attemptStatuses.find(s => s.value === status) || attemptStatuses[0];
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  // Format time duration
  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  // Calculate score percentage
  const getScorePercentage = (score, maxScore = 100) => {
    return Math.round((score / maxScore) * 100);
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
    fetchAttempts();
  }, [page, search, quizFilter, statusFilter, activeTab]);

  // Filter attempts for current tab
  const filteredAttempts = getFilteredAttempts();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Quiz Attempts</h1>
          <p className="text-gray-600 mt-1">
            Monitor and analyze user quiz performance
          </p>
        </div>
      </div>

      {/* Global Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Total Attempts</p>
                <p className="text-2xl font-bold text-gray-900">{summary.totalAttempts || 0}</p>
              </div>
              <Trophy className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Completed</p>
                <p className="text-2xl font-bold text-gray-900">{summary.completedAttempts || 0}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Avg Score</p>
                <p className="text-2xl font-bold text-gray-900">{Math.round(summary.avgScore || 0)}%</p>
              </div>
              <Target className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Today's Attempts</p>
                <p className="text-2xl font-bold text-gray-900">{summary.todayAttempts || 0}</p>
              </div>
              <Calendar className="h-8 w-8 text-orange-600" />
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
                placeholder="Search by user name, phone, or quiz..."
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
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="abandoned">Abandoned</SelectItem>
                <SelectItem value="paused">Paused</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => fetchAttempts()}
              disabled={loading}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for Attempt Status */}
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
            {/* Attempts Table for this tab */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {tab.label} ({filteredAttempts.length})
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
                ) : filteredAttempts.length === 0 ? (
                  <div className="text-center py-8">
                    <tab.icon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No {tab.label.toLowerCase()} found
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {search ? 'Try adjusting your search terms.' : `No ${tab.label.toLowerCase()} available yet.`}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead>Quiz</TableHead>
                          <TableHead>Score</TableHead>
                          <TableHead>Progress</TableHead>
                          <TableHead className="text-center">Time</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredAttempts.map((attempt) => {
                          const statusConfig = getStatusConfig(attempt.status);
                          const scorePercentage = getScorePercentage(attempt.score);
                          return (
                            <TableRow key={attempt._id}>
                              <TableCell>
                                <div>
                                  <div className="font-medium text-gray-900">
                                    {attempt.userId?.name || 'Unknown User'}
                                  </div>
                                  <div className="text-sm text-gray-500">
                                    {attempt.userId?.phone || attempt.userId?.email}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  <div className="font-medium">{attempt.quizId?.title || 'Unknown Quiz'}</div>
                                  <div className="text-gray-500">{attempt.quizId?.type || 'N/A'}</div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  <span className="font-medium">{attempt.score}%</span>
                                  {attempt.status === 'completed' && (
                                    <Badge variant={scorePercentage >= 60 ? 'default' : 'destructive'} className="text-xs">
                                      {scorePercentage >= 60 ? 'Pass' : 'Fail'}
                                    </Badge>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="w-24">
                                  <Progress value={scorePercentage} className="h-2" />
                                  <span className="text-xs text-gray-500 mt-1 block">{scorePercentage}%</span>
                                </div>
                              </TableCell>
                              <TableCell className="text-center">
                                <div className="text-sm">
                                  <Clock className="h-3 w-3 inline mr-1" />
                                  {formatDuration(attempt.timeSpent || 0)}
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge className={statusConfig.color}>
                                  <statusConfig.icon className="h-3 w-3 mr-1" />
                                  {statusConfig.label}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-sm text-gray-600">
                                {formatDate(attempt.createdAt)}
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
                                    <DropdownMenuItem onClick={() => handleViewAttempt(attempt)}>
                                      <Eye className="mr-2 h-4 w-4" />
                                      View Details
                                    </DropdownMenuItem>
                                    {attempt.status === 'in_progress' && (
                                      <>
                                        <DropdownMenuItem onClick={() => handleAttemptAction(attempt._id, 'update-status', { status: 'completed' })}>
                                          <CheckCircle className="mr-2 h-4 w-4" />
                                          Mark Complete
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleAttemptAction(attempt._id, 'update-status', { status: 'abandoned' })}>
                                          <XCircle className="mr-2 h-4 w-4" />
                                          Mark Abandoned
                                        </DropdownMenuItem>
                                      </>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem 
                                      className="text-red-600"
                                      onClick={() => handleDeleteAttempt(attempt._id)}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      Delete Attempt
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

      {/* View Attempt Details Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Quiz Attempt Details</DialogTitle>
            <DialogDescription>
              Detailed information about this quiz attempt
            </DialogDescription>
          </DialogHeader>
          {selectedAttempt && (
            <AttemptDetailsView attempt={selectedAttempt} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AttemptDetailsView({ attempt }) {
  const statusConfig = {
    in_progress: { label: 'In Progress', color: 'bg-blue-100 text-blue-800' },
    completed: { label: 'Completed', color: 'bg-green-100 text-green-800' },
    abandoned: { label: 'Abandoned', color: 'bg-red-100 text-red-800' },
    paused: { label: 'Paused', color: 'bg-yellow-100 text-yellow-800' }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  return (
    <div className="space-y-6">
      {/* Basic Info */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-sm font-medium text-gray-600">User</Label>
          <p className="text-sm font-medium">{attempt.userId?.name || 'Unknown'}</p>
          <p className="text-xs text-gray-500">{attempt.userId?.phone || attempt.userId?.email}</p>
        </div>
        <div>
          <Label className="text-sm font-medium text-gray-600">Quiz</Label>
          <p className="text-sm font-medium">{attempt.quizId?.title || 'Unknown'}</p>
          <p className="text-xs text-gray-500">{attempt.quizId?.type || 'N/A'}</p>
        </div>
        <div>
          <Label className="text-sm font-medium text-gray-600">Status</Label>
          <Badge className={statusConfig[attempt.status]?.color}>
            {statusConfig[attempt.status]?.label}
          </Badge>
        </div>
        <div>
          <Label className="text-sm font-medium text-gray-600">Score</Label>
          <p className="text-lg font-bold">{attempt.score}%</p>
        </div>
      </div>

      {/* Progress */}
      <div>
        <Label className="text-sm font-medium text-gray-600">Progress</Label>
        <div className="mt-2">
          <Progress value={attempt.score} className="h-3" />
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>0%</span>
            <span>{attempt.score}%</span>
            <span>100%</span>
          </div>
        </div>
      </div>

      {/* Timing */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-sm font-medium text-gray-600">Time Spent</Label>
          <p className="text-sm">{formatDuration(attempt.timeSpent || 0)}</p>
        </div>
        <div>
          <Label className="text-sm font-medium text-gray-600">Started At</Label>
          <p className="text-sm">{formatDate(attempt.startedAt)}</p>
        </div>
        {attempt.completedAt && (
          <>
            <div>
              <Label className="text-sm font-medium text-gray-600">Completed At</Label>
              <p className="text-sm">{formatDate(attempt.completedAt)}</p>
            </div>
          </>
        )}
      </div>

      {/* Answers Summary */}
      {attempt.answers && attempt.answers.length > 0 && (
        <div>
          <Label className="text-sm font-medium text-gray-600">Answers Summary</Label>
          <div className="mt-2 space-y-2">
            <div className="flex justify-between text-sm">
              <span>Total Questions:</span>
              <span>{attempt.answers.length}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Correct Answers:</span>
              <span className="text-green-600">
                {attempt.answers.filter(a => a.isCorrect).length}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Incorrect Answers:</span>
              <span className="text-red-600">
                {attempt.answers.filter(a => !a.isCorrect).length}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Quiz Settings */}
      {attempt.quizId?.settings && (
        <div>
          <Label className="text-sm font-medium text-gray-600">Quiz Settings</Label>
          <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Total Questions:</span>
              <span className="ml-2">{attempt.quizId.settings.totalQuestions}</span>
            </div>
            <div>
              <span className="text-gray-600">Time Limit:</span>
              <span className="ml-2">{attempt.quizId.settings.timeLimit} minutes</span>
            </div>
            <div>
              <span className="text-gray-600">Difficulty:</span>
              <span className="ml-2 capitalize">{attempt.quizId.settings.difficulty}</span>
            </div>
            <div>
              <span className="text-gray-600">Passing Score:</span>
              <span className="ml-2">{attempt.quizId.settings.passingScore}%</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 