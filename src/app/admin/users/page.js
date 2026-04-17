'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '../../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Checkbox } from '../../../components/ui/checkbox';
import { Alert, AlertDescription } from '../../../components/ui/alert';
import { Textarea } from '../../../components/ui/textarea';
import { 
  Users, 
  Shield,
  Search,
  Filter,
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Eye,
  UserPlus,
  PhoneIcon,
  CheckCircle,
  XCircle,
  Clock,
  Wallet,
  RefreshCw,
  UserCheck,
  UserX,
  Crown,
  Loader2,
  Check,
  CreditCard
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import { useSession } from 'next-auth/react';

export default function UsersPage() {
  const { data: session } = useSession();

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
      // Handle unauthorized - NextAuth will handle this automatically
      throw new Error('Unauthorized');
    }

    return response;
  };
  
  // Regular Users State
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersPagination, setUsersPagination] = useState({});
  const [usersSummary, setUsersSummary] = useState({});
  const [usersSearch, setUsersSearch] = useState('');
  const [usersStatus, setUsersStatus] = useState('all');
  const [usersPage, setUsersPage] = useState(1);

  // Admins State  
  const [admins, setAdmins] = useState([]);
  const [adminsLoading, setAdminsLoading] = useState(true);
  const [adminsPagination, setAdminsPagination] = useState({});
  const [adminsSummary, setAdminsSummary] = useState({});
  const [adminsSearch, setAdminsSearch] = useState('');
  const [adminsStatus, setAdminsStatus] = useState('all');
  const [adminsPage, setAdminsPage] = useState(1);

  // Dialog States
  const [createAdminDialogOpen, setCreateAdminDialogOpen] = useState(false);
  const [createUserDialogOpen, setCreateUserDialogOpen] = useState(false);
  const [editUserDialogOpen, setEditUserDialogOpen] = useState(false);
  const [editAdminDialogOpen, setEditAdminDialogOpen] = useState(false);
  const [activateSubscriptionDialogOpen, setActivateSubscriptionDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [subscriptionPlans, setSubscriptionPlans] = useState([]);
  const [activationData, setActivationData] = useState({
    planId: 'basic',
    startDate: '',
    endDate: '',
    reason: '',
    payment: {
      gateway: 'admin_manual',
      transactionId: '',
      orderId: '',
      paymentId: '',
      signature: '',
      amount: '',
      currency: 'INR'
    }
  });
  
  const [newAdminData, setNewAdminData] = useState({
    name: '',
    phone: '',
    adminLevel: 'standard',
    permissions: []
  });

  const [newUserData, setNewUserData] = useState({
    name: '',
    phone: '',
    referralCode: '',
    preferences: {
      language: 'en',
      notifications: true
    }
  });

  const [editUserData, setEditUserData] = useState({
    name: '',
    phone: '',
    preferences: {
      language: 'en',
      notifications: true
    },
    profileImage: ''
  });

  const [editAdminData, setEditAdminData] = useState({
    name: '',
    phone: '',
    adminLevel: 'standard',
    permissions: []
  });

  // Fetch Regular Users
  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const params = new URLSearchParams({
        page: usersPage.toString(),
        limit: '20',
        search: usersSearch,
        status: usersStatus
      });

      const response = await makeAuthenticatedRequest(`/api/admin/users?${params}`);
      const data = await response.json();

      if (data.success) {
        setUsers(data.data.users);
        setUsersPagination(data.data.pagination);
        setUsersSummary(data.data.summary);
      } else {
        console.error('Failed to fetch users:', data.message);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setUsersLoading(false);
    }
  };

  // Fetch Admins
  const fetchAdmins = async () => {
    try {
      setAdminsLoading(true);
      const params = new URLSearchParams({
        page: adminsPage.toString(),
        limit: '20',
        search: adminsSearch,
        status: adminsStatus
      });

      const response = await makeAuthenticatedRequest(`/api/admin/admins?${params}`);
      const data = await response.json();

      if (data.success) {
        setAdmins(data.data.admins);
        setAdminsPagination(data.data.pagination);
        setAdminsSummary(data.data.summary);
      } else {
        console.error('Failed to fetch admins:', data.message);
      }
    } catch (error) {
      console.error('Error fetching admins:', error);
    } finally {
      setAdminsLoading(false);
    }
  };

  // Handle User Actions
  const handleUserAction = async (userId, action, data = {}) => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/users', {
        method: 'PATCH',
        body: JSON.stringify({ userId, action, data })
      });

      const result = await response.json();
      if (result.success) {
        fetchUsers(); // Refresh users list
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error updating user:', error);
      alert('Failed to update user');
    }
  };

  // Handle Admin Actions
  const handleAdminAction = async (adminId, action, data = {}) => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/admins', {
        method: 'PATCH',
        body: JSON.stringify({ adminId, action, data })
      });

      const result = await response.json();
      if (result.success) {
        fetchAdmins(); // Refresh admins list
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error updating admin:', error);
      alert('Failed to update admin');
    }
  };

  // Create New User
  const handleCreateUser = async () => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify(newUserData)
      });

      const result = await response.json();
      if (result.success) {
        setCreateUserDialogOpen(false);
        setNewUserData({ 
          name: '', 
          phone: '', 
          referralCode: '', 
          preferences: { language: 'en', notifications: true } 
        });
        fetchUsers();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error creating user:', error);
      alert('Failed to create user');
    }
  };

  // Create New Admin
  const handleCreateAdmin = async () => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/admins', {
        method: 'POST',
        body: JSON.stringify(newAdminData)
      });

      const result = await response.json();
      if (result.success) {
        setCreateAdminDialogOpen(false);
        setNewAdminData({ name: '', phone: '', adminLevel: 'standard', permissions: [] });
        fetchAdmins();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error creating admin:', error);
      alert('Failed to create admin');
    }
  };

  // Edit User
  const handleEditUser = async (user) => {
    try {
      // Fetch detailed user data
      const response = await makeAuthenticatedRequest(`/api/admin/users/${user._id}`);
      const data = await response.json();
      
      if (data.success) {
        setSelectedUser(data.data);
        setEditUserData({
          name: data.data.name,
          phone: data.data.phone,
          preferences: data.data.preferences || { language: 'en', notifications: true },
          profileImage: data.data.profileImage || ''
        });
        setEditUserDialogOpen(true);
      }
    } catch (error) {
      console.error('Error fetching user details:', error);
      alert('Failed to load user details');
    }
  };

  // Update User
  const handleUpdateUser = async () => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/users', {
        method: 'PATCH',
        body: JSON.stringify({
          userId: selectedUser._id,
          action: 'update-profile',
          data: editUserData
        })
      });

      const result = await response.json();
      if (result.success) {
        setEditUserDialogOpen(false);
        setSelectedUser(null);
        fetchUsers();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error updating user:', error);
      alert('Failed to update user');
    }
  };

  // Edit Admin
  const handleEditAdmin = async (admin) => {
    try {
      const response = await makeAuthenticatedRequest(`/api/admin/admins/${admin._id}`);
      const data = await response.json();
      
      if (data.success) {
        setSelectedAdmin(data.data);
        setEditAdminData({
          name: data.data.name,
          phone: data.data.phone,
          adminLevel: data.data.adminLevel || 'standard',
          permissions: data.data.permissions || []
        });
        setEditAdminDialogOpen(true);
      }
    } catch (error) {
      console.error('Error fetching admin details:', error);
      alert('Failed to load admin details');
    }
  };

  // Update Admin
  const handleUpdateAdmin = async () => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/admins', {
        method: 'PATCH',
        body: JSON.stringify({
          adminId: selectedAdmin._id,
          action: 'update-profile',
          data: editAdminData
        })
      });

      const result = await response.json();
      if (result.success) {
        setEditAdminDialogOpen(false);
        setSelectedAdmin(null);
        fetchAdmins();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error updating admin:', error);
      alert('Failed to update admin');
    }
  };

  // Delete User
  const handleDeleteUser = async (userId) => {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;

    try {
      const response = await makeAuthenticatedRequest(`/api/admin/users?id=${userId}`, {
        method: 'DELETE'
      });

      const result = await response.json();
      if (result.success) {
        fetchUsers();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error deleting user:', error);
      alert('Failed to delete user');
    }
  };

  // Delete Admin
  const handleDeleteAdmin = async (adminId) => {
    if (!confirm('Are you sure you want to delete this admin?')) return;

    try {
      const response = await makeAuthenticatedRequest(`/api/admin/admins?id=${adminId}`, {
        method: 'DELETE'
      });

      const result = await response.json();
      if (result.success) {
        fetchAdmins();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error deleting admin:', error);
      alert('Failed to delete admin');
    }
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString() + ' ' + 
           new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Get status badge props
  const getStatusBadge = (user) => {
    if (!user.isActive) return { variant: 'secondary', text: 'Inactive', icon: UserX };
    if (user.accountStatus === 'suspended') return { variant: 'destructive', text: 'Suspended', icon: XCircle };
    if (user.accountStatus === 'active') return { variant: 'default', text: 'Active', icon: CheckCircle };
    return { variant: 'outline', text: 'Unknown', icon: Clock };
  };

  // Get admin level badge
  const getAdminLevelBadge = (level) => {
    if (level === 'super') return { variant: 'default', text: 'Super Admin', icon: Crown };
    return { variant: 'secondary', text: 'Standard', icon: Shield };
  };

  // Fetch subscription plans
  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const response = await fetch('/api/admin/subscription/plans');
        const data = await response.json();
        if (data.success) {
          setSubscriptionPlans(data.data || []);
        }
      } catch (err) {
        console.error('Failed to fetch subscription plans:', err);
      }
    };
    fetchPlans();
  }, []);

  // Handle open activation dialog
  const handleOpenActivateDialog = (user) => {
    setSelectedUser(user);
    setActivationData({
      planId: 'basic',
      startDate: '',
      endDate: '',
      reason: '',
      payment: {
        gateway: 'admin_manual',
        transactionId: '',
        orderId: '',
        paymentId: '',
        signature: '',
        amount: '',
        currency: 'INR'
      }
    });
    setActivateSubscriptionDialogOpen(true);
  };

  // Handle activate subscription
  const handleActivateSubscription = async () => {
    if (!selectedUser?._id) {
      alert('User ID is required');
      return;
    }

    if (!activationData.planId) {
      alert('Please select a subscription plan');
      return;
    }

    try {
      const payload = {
        planId: activationData.planId,
        reason: activationData.reason || undefined,
        ...(activationData.startDate && { startDate: activationData.startDate }),
        ...(activationData.endDate && { endDate: activationData.endDate }),
      };

      // Add payment details if any are provided
      const hasPaymentDetails = 
        activationData.payment.transactionId || 
        activationData.payment.orderId || 
        activationData.payment.paymentId ||
        activationData.payment.amount;

      if (hasPaymentDetails) {
        payload.payment = {};
        if (activationData.payment.gateway) payload.payment.gateway = activationData.payment.gateway;
        if (activationData.payment.transactionId) payload.payment.transactionId = activationData.payment.transactionId;
        if (activationData.payment.orderId) payload.payment.orderId = activationData.payment.orderId;
        if (activationData.payment.paymentId) payload.payment.paymentId = activationData.payment.paymentId;
        if (activationData.payment.signature) payload.payment.signature = activationData.payment.signature;
        if (activationData.payment.amount) payload.payment.amount = parseFloat(activationData.payment.amount);
        if (activationData.payment.currency) payload.payment.currency = activationData.payment.currency;
      }

      const response = await fetch(`/api/admin/subscription/users/${selectedUser._id}/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.success) {
        alert(`Subscription activated successfully for ${selectedUser.name || selectedUser.phone}`);
        setActivateSubscriptionDialogOpen(false);
        fetchUsers(); // Refresh users list
      } else {
        alert(data.message || data.error || 'Failed to activate subscription');
      }
    } catch (err) {
      console.error('Failed to activate subscription:', err);
      alert('Failed to activate subscription');
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [usersPage, usersSearch, usersStatus]);

  useEffect(() => {
    fetchAdmins();
  }, [adminsPage, adminsSearch, adminsStatus]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-600 mt-1">
            Manage regular users and administrators
          </p>
        </div>
      </div>

      <Tabs defaultValue="users" className="space-y-6">
        <TabsList>
          <TabsTrigger value="users" className="flex items-center space-x-2">
            <Users className="h-4 w-4" />
            <span>Regular Users</span>
          </TabsTrigger>
          <TabsTrigger value="admins" className="flex items-center space-x-2">
            <Shield className="h-4 w-4" />
            <span>Administrators</span>
          </TabsTrigger>
        </TabsList>

        {/* Regular Users Tab */}
        <TabsContent value="users" className="space-y-6">
          {/* Users Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">Total Users</p>
                    <p className="text-2xl font-bold text-gray-900">{usersSummary.totalUsers || 0}</p>
                  </div>
                  <Users className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">Active Users</p>
                    <p className="text-2xl font-bold text-gray-900">{usersSummary.activeUsers || 0}</p>
                  </div>
                  <UserCheck className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">New Today</p>
                    <p className="text-2xl font-bold text-gray-900">{usersSummary.newUsersToday || 0}</p>
                  </div>
                  <UserPlus className="h-8 w-8 text-purple-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">Avg Quizzes</p>
                    <p className="text-2xl font-bold text-gray-900">{(usersSummary.avgQuizzes || 0).toFixed(1)}</p>
                  </div>
                  <Wallet className="h-8 w-8 text-orange-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Users Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search users by name, phone, or referral code..."
                    value={usersSearch}
                    onChange={(e) => setUsersSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={usersStatus} onValueChange={setUsersStatus}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
                                 <Button
                   variant="outline"
                   onClick={() => fetchUsers()}
                   disabled={usersLoading}
                 >
                   <RefreshCw className={`mr-2 h-4 w-4 ${usersLoading ? 'animate-spin' : ''}`} />
                   Refresh
                 </Button>
                 <Button onClick={() => setCreateUserDialogOpen(true)}>
                   <Plus className="mr-2 h-4 w-4" />
                   Add User
                 </Button>
              </div>
            </CardContent>
          </Card>

          {/* Users Table */}
          <Card>
            <CardHeader>
              <CardTitle>Regular Users ({usersPagination.totalCount || 0})</CardTitle>
              <CardDescription>
                Manage regular user accounts and their status
              </CardDescription>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div className="flex items-center justify-center h-64">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-center">Quizzes</TableHead>
                        <TableHead className="text-center">Score</TableHead>
                        <TableHead className="text-center">Referrals</TableHead>
                        <TableHead>Joined</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((user) => {
                        const statusBadge = getStatusBadge(user);
                        return (
                          <TableRow key={user._id}>
                            <TableCell>
                              <div>
                                <div className="font-medium text-gray-900">{user.name}</div>
                                <div className="text-sm text-gray-500">{user.phone}</div>
                                {user.referralCode && (
                                  <div className="text-xs text-blue-600">{user.referralCode}</div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={statusBadge.variant}>
                                <statusBadge.icon className="h-3 w-3 mr-1" />
                                {statusBadge.text}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              {user.stats?.totalQuizzes || 0}
                            </TableCell>
                            <TableCell className="text-center">
                              {user.stats?.averageScore || 0}%
                            </TableCell>
                            <TableCell className="text-center">
                              {user.totalReferrals || 0}
                            </TableCell>
                            <TableCell className="text-sm text-gray-600">
                              {formatDate(user.createdAt)}
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                                                 <DropdownMenuContent align="end">
                                   <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                   <DropdownMenuItem onClick={() => handleEditUser(user)}>
                                     <Edit className="mr-2 h-4 w-4" />
                                     Edit User
                                   </DropdownMenuItem>
                                   <DropdownMenuItem onClick={() => handleUserAction(user._id, 'reset-password')}>
                                     <RefreshCw className="mr-2 h-4 w-4" />
                                     Reset Password
                                   </DropdownMenuItem>
                                   <DropdownMenuSeparator />
                                   <DropdownMenuItem onClick={() => handleUserAction(user._id, 'toggle-status')}>
                                     {user.isActive ? <UserX className="mr-2 h-4 w-4" /> : <UserCheck className="mr-2 h-4 w-4" />}
                                     {user.isActive ? 'Deactivate' : 'Activate'}
                                   </DropdownMenuItem>
                                   <DropdownMenuItem onClick={() => handleUserAction(user._id, user.accountStatus === 'suspended' ? 'activate' : 'suspend')}>
                                     {user.accountStatus === 'suspended' ? <CheckCircle className="mr-2 h-4 w-4" /> : <XCircle className="mr-2 h-4 w-4" />}
                                     {user.accountStatus === 'suspended' ? 'Unsuspend' : 'Suspend'}
                                   </DropdownMenuItem>
                                   <DropdownMenuSeparator />
                                   <DropdownMenuItem>
                                     <Eye className="mr-2 h-4 w-4" />
                                     View Profile
                                   </DropdownMenuItem>
                                   <DropdownMenuItem>
                                     <Wallet className="mr-2 h-4 w-4" />
                                     View Wallet
                                   </DropdownMenuItem>
                                   <DropdownMenuItem onClick={() => handleOpenActivateDialog(user)}>
                                     <CreditCard className="mr-2 h-4 w-4" />
                                     Activate Subscription
                                   </DropdownMenuItem>
                                   <DropdownMenuSeparator />
                                   <DropdownMenuItem 
                                     className="text-red-600"
                                     onClick={() => handleDeleteUser(user._id)}
                                   >
                                     <Trash2 className="mr-2 h-4 w-4" />
                                     Delete User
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

              {/* Users Pagination */}
              {usersPagination.totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-gray-600">
                    Page {usersPagination.currentPage} of {usersPagination.totalPages}
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setUsersPage(p => Math.max(1, p - 1))}
                      disabled={!usersPagination.hasPrev}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setUsersPage(p => p + 1)}
                      disabled={!usersPagination.hasNext}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Administrators Tab */}
        <TabsContent value="admins" className="space-y-6">
          {/* Admins Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">Total Admins</p>
                    <p className="text-2xl font-bold text-gray-900">{adminsSummary.totalAdmins || 0}</p>
                  </div>
                  <Shield className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">Active Admins</p>
                    <p className="text-2xl font-bold text-gray-900">{adminsSummary.activeAdmins || 0}</p>
                  </div>
                  <UserCheck className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">Super Admins</p>
                    <p className="text-2xl font-bold text-gray-900">{adminsSummary.superAdmins || 0}</p>
                  </div>
                  <Crown className="h-8 w-8 text-purple-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">Recently Active</p>
                    <p className="text-2xl font-bold text-gray-900">{adminsSummary.recentlyActive || 0}</p>
                  </div>
                  <Clock className="h-8 w-8 text-orange-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Admins Filters & Actions */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search admins by name or phone..."
                    value={adminsSearch}
                    onChange={(e) => setAdminsSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={adminsStatus} onValueChange={setAdminsStatus}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  onClick={() => fetchAdmins()}
                  disabled={adminsLoading}
                >
                  <RefreshCw className={`mr-2 h-4 w-4 ${adminsLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
                <Dialog open={createAdminDialogOpen} onOpenChange={setCreateAdminDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Admin
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create New Administrator</DialogTitle>
                      <DialogDescription>
                        Add a new admin user to the system
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="admin-name">Full Name</Label>
                        <Input
                          id="admin-name"
                          value={newAdminData.name}
                          onChange={(e) => setNewAdminData(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="Enter admin name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="admin-phone">Phone Number</Label>
                        <Input
                          id="admin-phone"
                          value={newAdminData.phone}
                          onChange={(e) => setNewAdminData(prev => ({ ...prev, phone: e.target.value }))}
                          placeholder="+91 9876543210"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="admin-level">Admin Level</Label>
                        <Select
                          value={newAdminData.adminLevel}
                          onValueChange={(value) => setNewAdminData(prev => ({ ...prev, adminLevel: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select admin level" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="standard">Standard Admin</SelectItem>
                            <SelectItem value="super">Super Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex justify-end space-x-2 pt-4">
                        <Button variant="outline" onClick={() => setCreateAdminDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button onClick={handleCreateAdmin}>
                          Create Admin
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>

          {/* Admins Table */}
          <Card>
            <CardHeader>
              <CardTitle>Administrators ({adminsPagination.totalCount || 0})</CardTitle>
              <CardDescription>
                Manage administrator accounts and permissions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {adminsLoading ? (
                <div className="flex items-center justify-center h-64">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Admin</TableHead>
                        <TableHead>Level</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Permissions</TableHead>
                        <TableHead>Last Active</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {admins.map((admin) => {
                        const statusBadge = getStatusBadge(admin);
                        const levelBadge = getAdminLevelBadge(admin.adminLevel);
                        return (
                          <TableRow key={admin._id}>
                            <TableCell>
                              <div>
                                <div className="font-medium text-gray-900">{admin.name}</div>
                                <div className="text-sm text-gray-500">{admin.phone}</div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant={levelBadge.variant}>
                                <levelBadge.icon className="h-3 w-3 mr-1" />
                                {levelBadge.text}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant={statusBadge.variant}>
                                <statusBadge.icon className="h-3 w-3 mr-1" />
                                {statusBadge.text}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm text-gray-600">
                                {admin.permissions?.length || 0} permissions
                              </div>
                            </TableCell>
                            <TableCell className="text-sm text-gray-600">
                              {admin.lastActiveFormatted || 'Never'}
                            </TableCell>
                            <TableCell className="text-sm text-gray-600">
                              {formatDate(admin.createdAt)}
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" className="h-8 w-8 p-0">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                                                 <DropdownMenuContent align="end">
                                   <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                   <DropdownMenuItem onClick={() => handleEditAdmin(admin)}>
                                     <Edit className="mr-2 h-4 w-4" />
                                     Edit Admin
                                   </DropdownMenuItem>
                                   <DropdownMenuItem onClick={() => handleAdminAction(admin._id, 'reset-password')}>
                                     <Shield className="mr-2 h-4 w-4" />
                                     Reset Password
                                   </DropdownMenuItem>
                                   <DropdownMenuSeparator />
                                   <DropdownMenuItem onClick={() => handleAdminAction(admin._id, 'toggle-status')}>
                                     {admin.isActive ? <UserX className="mr-2 h-4 w-4" /> : <UserCheck className="mr-2 h-4 w-4" />}
                                     {admin.isActive ? 'Deactivate' : 'Activate'}
                                   </DropdownMenuItem>
                                   <DropdownMenuSeparator />
                                   <DropdownMenuItem 
                                     className="text-red-600"
                                     onClick={() => handleDeleteAdmin(admin._id)}
                                   >
                                     <Trash2 className="mr-2 h-4 w-4" />
                                     Delete Admin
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

              {/* Admins Pagination */}
              {adminsPagination.totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-gray-600">
                    Page {adminsPagination.currentPage} of {adminsPagination.totalPages}
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setAdminsPage(p => Math.max(1, p - 1))}
                      disabled={!adminsPagination.hasPrev}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setAdminsPage(p => p + 1)}
                      disabled={!adminsPagination.hasNext}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
                 </TabsContent>
       </Tabs>

       {/* Create User Dialog */}
       <Dialog open={createUserDialogOpen} onOpenChange={setCreateUserDialogOpen}>
         <DialogContent className="max-w-md">
           <DialogHeader>
             <DialogTitle>Create New User</DialogTitle>
             <DialogDescription>
               Add a new regular user to the system
             </DialogDescription>
           </DialogHeader>
           <div className="space-y-4">
             <div className="space-y-2">
               <Label htmlFor="user-name">Full Name *</Label>
               <Input
                 id="user-name"
                 value={newUserData.name}
                 onChange={(e) => setNewUserData(prev => ({ ...prev, name: e.target.value }))}
                 placeholder="Enter user name"
               />
             </div>
             <div className="space-y-2">
               <Label htmlFor="user-phone">Phone Number *</Label>
               <Input
                 id="user-phone"
                 value={newUserData.phone}
                 onChange={(e) => setNewUserData(prev => ({ ...prev, phone: e.target.value }))}
                 placeholder="+91 9876543210"
               />
             </div>
             <div className="space-y-2">
               <Label htmlFor="user-referral">Referral Code (Optional)</Label>
               <Input
                 id="user-referral"
                 value={newUserData.referralCode}
                 onChange={(e) => setNewUserData(prev => ({ ...prev, referralCode: e.target.value }))}
                 placeholder="Enter referral code"
               />
             </div>
             <div className="space-y-2">
               <Label htmlFor="user-language">Language</Label>
               <Select
                 value={newUserData.preferences.language}
                 onValueChange={(value) => setNewUserData(prev => ({ 
                   ...prev, 
                   preferences: { ...prev.preferences, language: value } 
                 }))}
               >
                 <SelectTrigger>
                   <SelectValue placeholder="Select language" />
                 </SelectTrigger>
                 <SelectContent>
                   <SelectItem value="en">English</SelectItem>
                   <SelectItem value="hi">Hindi</SelectItem>
                   <SelectItem value="es">Spanish</SelectItem>
                 </SelectContent>
               </Select>
             </div>
             <div className="flex items-center space-x-2">
               <Checkbox
                 id="user-notifications"
                 checked={newUserData.preferences.notifications}
                 onCheckedChange={(checked) => setNewUserData(prev => ({ 
                   ...prev, 
                   preferences: { ...prev.preferences, notifications: checked } 
                 }))}
               />
               <Label htmlFor="user-notifications">Enable notifications</Label>
             </div>
             <div className="flex justify-end space-x-2 pt-4">
               <Button variant="outline" onClick={() => setCreateUserDialogOpen(false)}>
                 Cancel
               </Button>
               <Button onClick={handleCreateUser}>
                 Create User
               </Button>
             </div>
           </div>
         </DialogContent>
       </Dialog>

       {/* Edit User Dialog */}
       <Dialog open={editUserDialogOpen} onOpenChange={setEditUserDialogOpen}>
         <DialogContent className="max-w-md">
           <DialogHeader>
             <DialogTitle>Edit User</DialogTitle>
             <DialogDescription>
               Update user information
             </DialogDescription>
           </DialogHeader>
           {selectedUser && (
             <div className="space-y-4">
               <div className="space-y-2">
                 <Label htmlFor="edit-user-name">Full Name *</Label>
                 <Input
                   id="edit-user-name"
                   value={editUserData.name}
                   onChange={(e) => setEditUserData(prev => ({ ...prev, name: e.target.value }))}
                   placeholder="Enter user name"
                 />
               </div>
               <div className="space-y-2">
                 <Label htmlFor="edit-user-phone">Phone Number *</Label>
                 <Input
                   id="edit-user-phone"
                   value={editUserData.phone}
                   onChange={(e) => setEditUserData(prev => ({ ...prev, phone: e.target.value }))}
                   placeholder="+91 9876543210"
                 />
               </div>
               <div className="space-y-2">
                 <Label htmlFor="edit-user-image">Profile Image URL</Label>
                 <Input
                   id="edit-user-image"
                   value={editUserData.profileImage}
                   onChange={(e) => setEditUserData(prev => ({ ...prev, profileImage: e.target.value }))}
                   placeholder="https://example.com/image.jpg"
                 />
               </div>
               <div className="space-y-2">
                 <Label htmlFor="edit-user-language">Language</Label>
                 <Select
                   value={editUserData.preferences.language}
                   onValueChange={(value) => setEditUserData(prev => ({ 
                     ...prev, 
                     preferences: { ...prev.preferences, language: value } 
                   }))}
                 >
                   <SelectTrigger>
                     <SelectValue placeholder="Select language" />
                   </SelectTrigger>
                   <SelectContent>
                     <SelectItem value="en">English</SelectItem>
                     <SelectItem value="hi">Hindi</SelectItem>
                     <SelectItem value="es">Spanish</SelectItem>
                   </SelectContent>
                 </Select>
               </div>
               <div className="flex items-center space-x-2">
                 <Checkbox
                   id="edit-user-notifications"
                   checked={editUserData.preferences.notifications}
                   onCheckedChange={(checked) => setEditUserData(prev => ({ 
                     ...prev, 
                     preferences: { ...prev.preferences, notifications: checked } 
                   }))}
                 />
                 <Label htmlFor="edit-user-notifications">Enable notifications</Label>
               </div>
               
               {/* User Stats Display */}
               <div className="border-t pt-4">
                 <h4 className="font-medium mb-2">User Statistics</h4>
                 <div className="grid grid-cols-2 gap-2 text-sm">
                   <div>Quizzes: {selectedUser.stats?.totalQuizzes || 0}</div>
                   <div>Score: {selectedUser.stats?.averageScore || 0}%</div>
                   <div>Referrals: {selectedUser.actualReferrals || 0}</div>
                   <div>Wallet: ₹{selectedUser.wallet?.balance || 0}</div>
                 </div>
               </div>

               <div className="flex justify-end space-x-2 pt-4">
                 <Button variant="outline" onClick={() => setEditUserDialogOpen(false)}>
                   Cancel
                 </Button>
                 <Button onClick={handleUpdateUser}>
                   Update User
                 </Button>
               </div>
             </div>
           )}
         </DialogContent>
       </Dialog>

       {/* Edit Admin Dialog */}
       <Dialog open={editAdminDialogOpen} onOpenChange={setEditAdminDialogOpen}>
         <DialogContent className="max-w-md">
           <DialogHeader>
             <DialogTitle>Edit Administrator</DialogTitle>
             <DialogDescription>
               Update admin information and permissions
             </DialogDescription>
           </DialogHeader>
           {selectedAdmin && (
             <div className="space-y-4">
               <div className="space-y-2">
                 <Label htmlFor="edit-admin-name">Full Name *</Label>
                 <Input
                   id="edit-admin-name"
                   value={editAdminData.name}
                   onChange={(e) => setEditAdminData(prev => ({ ...prev, name: e.target.value }))}
                   placeholder="Enter admin name"
                 />
               </div>
               <div className="space-y-2">
                 <Label htmlFor="edit-admin-phone">Phone Number *</Label>
                 <Input
                   id="edit-admin-phone"
                   value={editAdminData.phone}
                   onChange={(e) => setEditAdminData(prev => ({ ...prev, phone: e.target.value }))}
                   placeholder="+91 9876543210"
                 />
               </div>
               <div className="space-y-2">
                 <Label htmlFor="edit-admin-level">Admin Level</Label>
                 <Select
                   value={editAdminData.adminLevel}
                   onValueChange={(value) => setEditAdminData(prev => ({ ...prev, adminLevel: value }))}
                 >
                   <SelectTrigger>
                     <SelectValue placeholder="Select admin level" />
                   </SelectTrigger>
                   <SelectContent>
                     <SelectItem value="standard">Standard Admin</SelectItem>
                     <SelectItem value="super">Super Admin</SelectItem>
                   </SelectContent>
                 </Select>
               </div>
               
               <div className="space-y-2">
                 <Label>Permissions</Label>
                 <div className="space-y-2 max-h-32 overflow-y-auto border rounded p-2">
                   {['user_management', 'quiz_management', 'analytics', 'settings', 'admin_management'].map((permission) => (
                     <div key={permission} className="flex items-center space-x-2">
                       <Checkbox
                         id={`edit-${permission}`}
                         checked={editAdminData.permissions.includes(permission)}
                         onCheckedChange={(checked) => {
                           setEditAdminData(prev => ({
                             ...prev,
                             permissions: checked
                               ? [...prev.permissions, permission]
                               : prev.permissions.filter(p => p !== permission)
                           }));
                         }}
                       />
                       <Label htmlFor={`edit-${permission}`} className="text-sm">
                         {permission.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                       </Label>
                     </div>
                   ))}
                 </div>
               </div>

               <div className="flex justify-end space-x-2 pt-4">
                 <Button variant="outline" onClick={() => setEditAdminDialogOpen(false)}>
                   Cancel
                 </Button>
                 <Button onClick={handleUpdateAdmin}>
                   Update Admin
                 </Button>
               </div>
             </div>
           )}
        </DialogContent>
      </Dialog>

      {/* Activate Subscription Dialog */}
      <Dialog open={activateSubscriptionDialogOpen} onOpenChange={setActivateSubscriptionDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Activate Subscription</DialogTitle>
            <DialogDescription>
              {selectedUser 
                ? `Activate subscription for ${selectedUser.name || selectedUser.phone}`
                : 'Activate subscription for a user'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            {/* Plan Selection */}
            <div className="space-y-2">
              <Label htmlFor="planId">Subscription Plan *</Label>
              <Select 
                value={activationData.planId} 
                onValueChange={(v) => setActivationData({...activationData, planId: v})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {subscriptionPlans.filter(p => p.isActive).map((plan) => (
                    <SelectItem key={plan._id} value={plan.planId}>
                      {plan.displayName} - ₹{plan.price.inr}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date (Optional)</Label>
                <Input
                  id="startDate"
                  type="datetime-local"
                  value={activationData.startDate}
                  onChange={(e) => setActivationData({...activationData, startDate: e.target.value})}
                />
                <p className="text-xs text-muted-foreground">Leave empty to use current date</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">End Date (Optional)</Label>
                <Input
                  id="endDate"
                  type="datetime-local"
                  value={activationData.endDate}
                  onChange={(e) => setActivationData({...activationData, endDate: e.target.value})}
                />
                <p className="text-xs text-muted-foreground">Leave empty to calculate from plan duration</p>
              </div>
            </div>

            {/* Reason */}
            <div className="space-y-2">
              <Label htmlFor="reason">Reason (Optional)</Label>
              <Textarea
                id="reason"
                value={activationData.reason}
                onChange={(e) => setActivationData({...activationData, reason: e.target.value})}
                placeholder="e.g., Payment failed, manual activation"
                rows={2}
              />
            </div>

            {/* Payment Details Section */}
            <div className="border-t pt-4 space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Payment Details (Optional)</Label>
                <Badge variant="outline">Optional</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Fill in payment details if payment was received through a gateway
              </p>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="paymentGateway">Payment Gateway</Label>
                  <Select 
                    value={activationData.payment.gateway} 
                    onValueChange={(v) => setActivationData({
                      ...activationData, 
                      payment: {...activationData.payment, gateway: v}
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin_manual">Admin Manual</SelectItem>
                      <SelectItem value="razorpay">Razorpay</SelectItem>
                      <SelectItem value="cashfree">Cashfree</SelectItem>
                      <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="paymentAmount">Amount (₹)</Label>
                  <Input
                    id="paymentAmount"
                    type="number"
                    value={activationData.payment.amount}
                    onChange={(e) => setActivationData({
                      ...activationData, 
                      payment: {...activationData.payment, amount: e.target.value}
                    })}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="transactionId">Transaction ID</Label>
                  <Input
                    id="transactionId"
                    value={activationData.payment.transactionId}
                    onChange={(e) => setActivationData({
                      ...activationData, 
                      payment: {...activationData.payment, transactionId: e.target.value}
                    })}
                    placeholder="e.g., pay_ABC123XYZ"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="orderId">Order ID</Label>
                  <Input
                    id="orderId"
                    value={activationData.payment.orderId}
                    onChange={(e) => setActivationData({
                      ...activationData, 
                      payment: {...activationData.payment, orderId: e.target.value}
                    })}
                    placeholder="e.g., order_XYZ789ABC"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="paymentId">Payment ID</Label>
                  <Input
                    id="paymentId"
                    value={activationData.payment.paymentId}
                    onChange={(e) => setActivationData({
                      ...activationData, 
                      payment: {...activationData.payment, paymentId: e.target.value}
                    })}
                    placeholder="e.g., pay_ABC123XYZ"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signature">Signature (Optional)</Label>
                  <Input
                    id="signature"
                    value={activationData.payment.signature}
                    onChange={(e) => setActivationData({
                      ...activationData, 
                      payment: {...activationData.payment, signature: e.target.value}
                    })}
                    placeholder="Payment signature"
                  />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setActivateSubscriptionDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleActivateSubscription}>
              <Check className="mr-2 h-4 w-4" />
              Activate Subscription
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}