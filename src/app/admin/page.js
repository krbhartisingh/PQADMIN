'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Progress } from '../../components/ui/progress';
import { Input } from '../../components/ui/input';
import { 
  Users, 
  BookOpen, 
  Trophy, 
  Wallet, 
  TrendingUp, 
  Activity,
  PlusCircle,
  Eye,
  Search,
  Filter,
  Download,
  Calendar,
  Clock,
  Star,
  Award,
  Target,
  Zap,
  DollarSign,
  UserPlus,
  BarChart3,
  PieChart,
  LineChart,
  ArrowUpRight,
  ArrowDownRight,
  MoreVertical,
  RefreshCw
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';

export default function AdminDashboard() {
  const { data: session } = useSession();
  const [timeRange, setTimeRange] = useState('7d');
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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

  // Fetch dashboard data
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await makeAuthenticatedRequest(`/api/admin/dashboard?timeRange=${timeRange}`);
      const result = await response.json();

      if (result.success) {
        setDashboardData(result.data);
      } else {
        setError(result.message || 'Failed to fetch dashboard data');
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError('Failed to load dashboard. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle time range change
  const handleTimeRangeChange = (newTimeRange) => {
    setTimeRange(newTimeRange);
  };

  // Fetch data on component mount and when time range changes
  useEffect(() => {
    if (session) {
      fetchDashboardData();
    }
  }, [timeRange]);

  // Loading state
  if (loading) {
    return (
      <div className="space-y-6 pb-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6 pb-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={fetchDashboardData}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // No data state
  if (!dashboardData) {
    return (
      <div className="space-y-6 pb-8">
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-600">No dashboard data available.</p>
        </div>
      </div>
    );
  }

  // Extract data for easier access
  const {
    stats,
    growth,
    recentActivities,
    topPerformers,
    engagement,
    revenue
  } = dashboardData;

  return (
    <div className="space-y-6 pb-8">
      {/* Header Section */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
            Welcome back, Admin! 👋
          </h1>
          <p className="text-gray-600 mt-1">
            Here's what's happening with PadhAQ today.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button variant="outline" size="sm">
            <Download className="mr-2 h-4 w-4" />
            Export Data
          </Button>
          <Button size="sm">
            <PlusCircle className="mr-2 h-4 w-4" />
            Create Quiz
          </Button>
        </div>
      </div>

      {/* Time Range Selector */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-gray-700">Time Range:</span>
        {['24h', '7d', '30d', '90d'].map((range) => (
          <Button
            key={range}
            variant={timeRange === range ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleTimeRangeChange(range)}
            className="text-xs"
          >
            {range === '24h' ? '24 Hours' : range === '7d' ? '7 Days' : range === '30d' ? '30 Days' : '90 Days'}
          </Button>
        ))}
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Users</CardTitle>
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="h-4 w-4 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{stats.totalUsers?.toLocaleString() || 0}</div>
            <div className="flex items-center mt-2">
              <ArrowUpRight className="h-3 w-3 text-green-600 mr-1" />
              <span className="text-xs text-green-600 font-medium">+{stats.newUsersToday || 0}</span>
              <span className="text-xs text-gray-500 ml-1">today</span>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Active Users</CardTitle>
            <div className="p-2 bg-green-100 rounded-lg">
              <Activity className="h-4 w-4 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{stats.activeUsers?.toLocaleString() || 0}</div>
            <div className="flex items-center mt-2">
              <span className="text-xs text-gray-500">
                {stats.totalUsers > 0 ? ((stats.activeUsers / stats.totalUsers) * 100).toFixed(1) : 0}% of total users
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Quizzes Completed</CardTitle>
            <div className="p-2 bg-purple-100 rounded-lg">
              <BookOpen className="h-4 w-4 text-purple-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">{stats.quizzesCompletedToday || 0}</div>
            <div className="flex items-center mt-2">
              {growth.quizGrowth >= 0 ? (
                <ArrowUpRight className="h-3 w-3 text-green-600 mr-1" />
              ) : (
                <ArrowDownRight className="h-3 w-3 text-red-600 mr-1" />
              )}
              <span className={`text-xs font-medium ${growth.quizGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {growth.quizGrowth >= 0 ? '+' : ''}{growth.quizGrowth || 0}%
              </span>
              <span className="text-xs text-gray-500 ml-1">vs yesterday</span>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Revenue</CardTitle>
            <div className="p-2 bg-yellow-100 rounded-lg">
              <DollarSign className="h-4 w-4 text-yellow-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">₹{((stats.totalRevenue || 0) / 1000).toFixed(0)}K</div>
            <div className="flex items-center mt-2">
              {growth.revenueGrowth >= 0 ? (
                <ArrowUpRight className="h-3 w-3 text-green-600 mr-1" />
              ) : (
                <ArrowDownRight className="h-3 w-3 text-red-600 mr-1" />
              )}
              <span className={`text-xs font-medium ${growth.revenueGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {growth.revenueGrowth >= 0 ? '+' : ''}{growth.revenueGrowth || 0}%
              </span>
              <span className="text-xs text-gray-500 ml-1">this month</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Avg Score</p>
                <p className="text-2xl font-bold text-blue-900">{stats.averageScore || 0}%</p>
              </div>
              <Target className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-green-50 to-green-100 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-600 font-medium">Completion Rate</p>
                <p className="text-2xl font-bold text-green-900">{stats.completionRate || 0}%</p>
              </div>
              <Award className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-600 font-medium">Total Quizzes</p>
                <p className="text-2xl font-bold text-purple-900">{stats.totalQuizzes || 0}</p>
              </div>
              <BookOpen className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-orange-600 font-medium">Engagement</p>
                <p className="text-2xl font-bold text-orange-900">{engagement.engagementScore || 94}%</p>
              </div>
              <Zap className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity Feed */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Live Activity Feed</CardTitle>
                <CardDescription>Real-time user activities on the platform</CardDescription>
              </div>
              <Button variant="outline" size="sm">
                <Eye className="mr-2 h-4 w-4" />
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivities?.map((activity) => (
                <div key={activity.id} className="flex items-center justify-between p-3 rounded-lg border hover:bg-gray-50 transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-semibold">
                        {activity.user.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{activity.user}</p>
                      <p className="text-xs text-gray-600">{activity.action}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    {activity.score && (
                      <div className="text-sm font-semibold text-green-600 mb-1">
                        {activity.score}%
                      </div>
                    )}
                    <div className="text-xs text-gray-500 flex items-center">
                      <Clock className="h-3 w-3 mr-1" />
                      {activity.time}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Performers */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">🏆 Top Performers</CardTitle>
                <CardDescription>This week's champions</CardDescription>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem>View Full Leaderboard</DropdownMenuItem>
                  <DropdownMenuItem>Export Rankings</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topPerformers?.map((performer, index) => (
                <div key={performer.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                      index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-orange-600' : 'bg-blue-500'
                    }`}>
                      {performer.rank}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{performer.name}</p>
                      <p className="text-xs text-gray-600">{performer.quizzes} quizzes</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-gray-900">{performer.score}%</div>
                    <div className="flex items-center">
                      <Star className="h-3 w-3 text-yellow-400 mr-1" />
                      <span className="text-xs text-gray-500">#{performer.rank}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center">
              <BarChart3 className="mr-2 h-5 w-5 text-blue-600" />
              User Engagement Metrics
            </CardTitle>
            <CardDescription>Key performance indicators for user activity</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Daily Active Users</span>
                <span className="text-sm font-bold text-gray-900">{engagement.dailyActiveUsers || 0}%</span>
              </div>
              <Progress value={engagement.dailyActiveUsers || 0} className="h-2" />
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Quiz Completion Rate</span>
                <span className="text-sm font-bold text-gray-900">{engagement.quizCompletionRate || 0}%</span>
              </div>
              <Progress value={engagement.quizCompletionRate || 0} className="h-2" />
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">User Retention (7 days)</span>
                <span className="text-sm font-bold text-gray-900">{engagement.userRetention || 0}%</span>
              </div>
              <Progress value={engagement.userRetention || 0} className="h-2" />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Average Session Time</span>
                <span className="text-sm font-bold text-gray-900">{engagement.avgSessionTime || '12 min'}</span>
              </div>
              <Progress value={80} className="h-2" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center">
              <PieChart className="mr-2 h-5 w-5 text-green-600" />
              Revenue Breakdown
            </CardTitle>
            <CardDescription>Income sources and distribution</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Premium Subscriptions</span>
                <span className="text-sm font-bold text-gray-900">₹{revenue.breakdown?.subscriptions?.toLocaleString() || 0}</span>
              </div>
              <Progress value={revenue.total > 0 ? (revenue.breakdown?.subscriptions || 0) / revenue.total * 100 : 0} className="h-2" />
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Quiz Purchases</span>
                <span className="text-sm font-bold text-gray-900">₹{revenue.breakdown?.quizPurchases?.toLocaleString() || 0}</span>
              </div>
              <Progress value={revenue.total > 0 ? (revenue.breakdown?.quizPurchases || 0) / revenue.total * 100 : 0} className="h-2" />
            </div>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">In-app Purchases</span>
                <span className="text-sm font-bold text-gray-900">₹{revenue.breakdown?.inAppPurchases?.toLocaleString() || 0}</span>
              </div>
              <Progress value={revenue.total > 0 ? (revenue.breakdown?.inAppPurchases || 0) / revenue.total * 100 : 0} className="h-2" />
            </div>

            <div className="pt-4 border-t">
              <div className="flex items-center justify-between">
                <span className="text-base font-semibold text-gray-900">Total Revenue</span>
                <span className="text-base font-bold text-green-600">₹{revenue.total?.toLocaleString() || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Actions</CardTitle>
          <CardDescription>Common admin tasks and shortcuts</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <Button variant="outline" className="h-20 flex-col space-y-2">
              <UserPlus className="h-6 w-6" />
              <span className="text-xs">Add User</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col space-y-2">
              <BookOpen className="h-6 w-6" />
              <span className="text-xs">Create Quiz</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col space-y-2">
              <BarChart3 className="h-6 w-6" />
              <span className="text-xs">View Analytics</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col space-y-2">
              <Download className="h-6 w-6" />
              <span className="text-xs">Export Data</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col space-y-2">
              <Trophy className="h-6 w-6" />
              <span className="text-xs">Competitions</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col space-y-2">
              <Wallet className="h-6 w-6" />
              <span className="text-xs">Manage Wallet</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 