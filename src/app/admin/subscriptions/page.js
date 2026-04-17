'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Switch } from '../../../components/ui/switch';
import { Alert, AlertDescription } from '../../../components/ui/alert';
import { Textarea } from '../../../components/ui/textarea';
import { 
  CreditCard,
  Plus,
  Edit,
  Trash2,
  Eye,
  Save,
  X,
  Star,
  Award,
  Crown,
  Check,
  Loader2,
  Users,
  Calendar,
  DollarSign,
  MoreHorizontal,
  Search,
  RefreshCw
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';

// Plan colors
const planColors = {
  free: { bg: 'bg-gray-100', text: 'text-gray-700', badge: 'bg-gray-500' },
  basic: { bg: 'bg-blue-100', text: 'text-blue-700', badge: 'bg-blue-500' },
  premium: { bg: 'bg-yellow-100', text: 'text-yellow-700', badge: 'bg-yellow-500' },
  pro: { bg: 'bg-purple-100', text: 'text-purple-700', badge: 'bg-purple-500' },
};

const planIcons = {
  free: '📦',
  basic: '💎',
  premium: '⭐',
  pro: '👑',
};

export default function SubscriptionsPage() {
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState([]);
  const [userSubscriptions, setUserSubscriptions] = useState([]);
  const [subscriptionStats, setSubscriptionStats] = useState({
    totalSubscriptions: 0,
    activeSubscriptions: 0,
    totalEarnings: 0
  });
  const [subscriptionPagination, setSubscriptionPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalCount: 0,
    limit: 20,
    hasNext: false,
    hasPrev: false
  });
  const [subscriptionPage, setSubscriptionPage] = useState(1);
  const [subscriptionSearch, setSubscriptionSearch] = useState('');
  const [subscriptionStatusFilter, setSubscriptionStatusFilter] = useState('all');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const [viewDetailsDialogOpen, setViewDetailsDialogOpen] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState(null);
  
  // Activation dialog state
  const [activateDialogOpen, setActivateDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [selectedUserName, setSelectedUserName] = useState('');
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

  // Form state
  const [formData, setFormData] = useState({
    planId: 'basic',
    name: '',
    displayName: '',
    description: '',
    priceINR: 0,
    durationValue: 1,
    durationUnit: 'month',
    quizCredits: 0,
    dailyLimit: 0,
    adFreeExperience: false,
    popular: false,
    recommended: false,
    isActive: true,
    color: '#4A90E2',
    icon: 'workspace-premium',
    order: 0,
    razorpayPlanId: '',
    benefits: [],
    stripedOut: [],
  });

  const loadUserSubscriptions = async () => {
    try {
      const params = new URLSearchParams({
        page: subscriptionPage.toString(),
        limit: '20',
        ...(subscriptionSearch && { search: subscriptionSearch }),
        ...(subscriptionStatusFilter !== 'all' && { status: subscriptionStatusFilter })
      });

      const subsRes = await fetch(`/api/admin/subscription/users?${params}`);
      const subsData = await subsRes.json();
      
      if (subsData.success) {
        setUserSubscriptions(subsData.data || []);
        if (subsData.statistics) {
          setSubscriptionStats(subsData.statistics);
        }
        if (subsData.pagination) {
          setSubscriptionPagination(subsData.pagination);
        }
      }
    } catch (err) {
      console.error('Failed to load user subscriptions:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Reset to page 1 when search or filter changes
  useEffect(() => {
    setSubscriptionPage(1);
  }, [subscriptionSearch, subscriptionStatusFilter]);

  // Load subscriptions when page, search, or filter changes
  useEffect(() => {
    if (!loading) {
      loadUserSubscriptions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subscriptionPage, subscriptionSearch, subscriptionStatusFilter]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const plansRes = await fetch('/api/admin/subscription/plans');
      const plansData = await plansRes.json();
      
      if (plansData.success) {
        setPlans(plansData.data || []);
      }

      // Load user subscriptions with initial pagination
      await loadUserSubscriptions();
    } catch (err) {
      setError('Failed to load subscription data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (plan = null) => {
    if (plan) {
      setEditingPlan(plan);
      setFormData({
        planId: plan.planId,
        name: plan.name || '',
        displayName: plan.displayName || '',
        description: plan.description || '',
        priceINR: plan.price?.inr || 0,
        durationValue: plan.duration?.value || 1,
        durationUnit: plan.duration?.unit || 'month',
        quizCredits: plan.features?.quizGenerationCredits || 0,
        dailyLimit: plan.features?.dailyQuizLimit || 0,
        adFreeExperience: plan.features?.adFreeExperience || false,
        popular: plan.popular || false,
        recommended: plan.recommended || false,
        isActive: plan.isActive !== undefined ? plan.isActive : true,
        color: plan.color || '#4A90E2',
        icon: plan.icon || 'workspace-premium',
        order: plan.order || 0,
        razorpayPlanId: plan.razorpayPlanId || '',
        benefits: Array.isArray(plan.benefits) ? plan.benefits : [],
        stripedOut: Array.isArray(plan.stripedOut) ? plan.stripedOut : [],
      });
    } else {
      setEditingPlan(null);
      setFormData({
        planId: 'basic',
        name: '',
        displayName: '',
        description: '',
        priceINR: 0,
        durationValue: 1,
        durationUnit: 'month',
        quizCredits: 0,
        dailyLimit: 0,
        adFreeExperience: false,
        popular: false,
        recommended: false,
        isActive: true,
        color: '#4A90E2',
        icon: 'workspace-premium',
        order: 0,
        razorpayPlanId: '',
        benefits: [],
        stripedOut: [],
      });
    }
    setOpenDialog(true);
  };

  const handleSavePlan = async () => {
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const payload = {
        planId: formData.planId,
        name: formData.name || formData.displayName,
        displayName: formData.displayName,
        description: formData.description,
        price: {
          inr: parseFloat(formData.priceINR) || 0
        },
        duration: {
          value: parseInt(formData.durationValue) || 1,
          unit: formData.durationUnit || 'month',
        },
        features: {
          quizGenerationCredits: parseInt(formData.quizCredits) || 0,
          dailyQuizLimit: parseInt(formData.dailyLimit) || 0,
          adFreeExperience: formData.adFreeExperience || false,
        },
        benefits: Array.isArray(formData.benefits) ? formData.benefits.filter(b => b.trim() !== '') : [],
        stripedOut: Array.isArray(formData.stripedOut) ? formData.stripedOut.filter(s => s.trim() !== '') : [],
        popular: formData.popular || false,
        recommended: formData.recommended || false,
        isActive: formData.isActive !== undefined ? formData.isActive : true,
        color: formData.color || '#4A90E2',
        icon: formData.icon || 'workspace-premium',
        order: parseInt(formData.order) || (editingPlan ? editingPlan.order : plans.length),
        razorpayPlanId: formData.razorpayPlanId || null,
      };

      const url = editingPlan
        ? `/api/admin/subscription/plans/${editingPlan._id}`
        : '/api/admin/subscription/plans';
      
      const method = editingPlan ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(editingPlan ? 'Plan updated successfully' : 'Plan created successfully');
        setOpenDialog(false);
        loadData();
      } else {
        setError(data.message || 'Failed to save plan');
      }
    } catch (err) {
      setError('Failed to save plan');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePlan = async (planId) => {
    if (!confirm('Are you sure you want to delete this plan?')) return;

    try {
      const response = await fetch(`/api/admin/subscription/plans/${planId}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('Plan deleted successfully');
        loadData();
      } else {
        setError(data.message || 'Failed to delete plan');
      }
    } catch (err) {
      setError('Failed to delete plan');
      console.error(err);
    }
  };

  const handleToggleActive = async (plan) => {
    try {
      const response = await fetch(`/api/admin/subscription/plans/${plan._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...plan, isActive: !plan.isActive }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('Plan status updated');
        loadData();
      }
    } catch (err) {
      setError('Failed to update plan');
      console.error(err);
    }
  };

  const handleCancelUserSubscription = async (userId, userName) => {
    if (!confirm(`Are you sure you want to cancel the subscription for ${userName}?`)) return;

    try {
      const response = await fetch(`/api/admin/subscription/users/${userId}/cancel`, {
        method: 'POST',
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('User subscription cancelled successfully');
        loadUserSubscriptions(); // Refresh subscriptions list
      } else {
        setError(data.message || 'Failed to cancel subscription');
      }
    } catch (err) {
      setError('Failed to cancel subscription');
      console.error(err);
    }
  };

  const handleOpenActivateDialog = (userId = null, userName = '') => {
    setSelectedUserId(userId);
    setSelectedUserName(userName);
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
    setActivateDialogOpen(true);
  };

  const handleActivateSubscription = async () => {
    if (!selectedUserId) {
      setError('User ID is required');
      return;
    }

    if (!activationData.planId) {
      setError('Please select a subscription plan');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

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

      const response = await fetch(`/api/admin/subscription/users/${selectedUserId}/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(`Subscription activated successfully for ${selectedUserName || 'user'}`);
        setActivateDialogOpen(false);
        loadUserSubscriptions(); // Refresh subscriptions list
      } else {
        setError(data.message || data.error || 'Failed to activate subscription');
      }
    } catch (err) {
      setError('Failed to activate subscription');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Subscription Management</h1>
          <p className="text-muted-foreground">Manage subscription plans and monitor user subscriptions</p>
        </div>
        <Button onClick={() => handleOpenDialog()}>
          <Plus className="mr-2 h-4 w-4" />
          Add New Plan
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {success && (
        <Alert>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="plans" className="space-y-4">
        <TabsList>
          <TabsTrigger value="plans">Subscription Plans</TabsTrigger>
          <TabsTrigger value="users">User Subscriptions</TabsTrigger>
        </TabsList>

        {/* Plans Tab */}
        <TabsContent value="plans" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {plans.map((plan) => {
              const colors = planColors[plan.planId] || planColors.basic;
              return (
                <Card key={plan._id} className={`relative ${plan.popular ? 'border-yellow-400 border-2' : ''}`}>
                  {plan.popular && (
                    <Badge className="absolute top-2 right-2 bg-yellow-500">
                      <Star className="h-3 w-3 mr-1" />
                      Popular
                    </Badge>
                  )}
                  <CardHeader>
                    <div className="flex items-center space-x-3">
                      <div className={`text-4xl ${colors.bg} p-3 rounded-lg`}>
                        {planIcons[plan.planId] || '💎'}
                      </div>
                      <div className="flex-1">
                        <CardTitle>{plan.displayName}</CardTitle>
                        <Badge variant={plan.isActive ? 'default' : 'secondary'}>
                          {plan.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">{plan.description}</p>
                    
                    <div className="space-y-2">
                      <div className="flex items-baseline">
                        <span className="text-3xl font-bold">₹{plan.price.inr}</span>
                        <span className="text-muted-foreground ml-2">/{plan.duration.unit}</span>
                      </div>
                    </div>

                    <div className="space-y-1 text-sm">
                      <div className="flex items-center">
                        <Check className="h-4 w-4 mr-2 text-green-500" />
                        <span>
                          {plan.features.quizGenerationCredits === 0 
                            ? 'Unlimited quiz credits' 
                            : `${plan.features.quizGenerationCredits} quiz credits`}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <Check className="h-4 w-4 mr-2 text-green-500" />
                        <span>
                          {plan.features.dailyQuizLimit === 0 
                            ? 'Unlimited daily quizzes' 
                            : `${plan.features.dailyQuizLimit} quizzes/day`}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-4">
                      <Button size="sm" variant="outline" onClick={() => handleOpenDialog(plan)} className="flex-1">
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button 
                        size="sm" 
                        variant={plan.isActive ? 'outline' : 'default'} 
                        onClick={() => handleToggleActive(plan)}
                        className="flex-1"
                      >
                        {plan.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => handleDeletePlan(plan._id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* User Subscriptions Tab */}
        <TabsContent value="users" className="space-y-4">
          {/* Statistics Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Subscriptions</p>
                    <p className="text-2xl font-bold">{subscriptionStats.totalSubscriptions}</p>
                  </div>
                  <Users className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Active Subscriptions</p>
                    <p className="text-2xl font-bold">{subscriptionStats.activeSubscriptions}</p>
                  </div>
                  <Check className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Earnings</p>
                    <p className="text-2xl font-bold">₹{subscriptionStats.totalEarnings.toLocaleString('en-IN')}</p>
                  </div>
                  <DollarSign className="h-8 w-8 text-yellow-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>User Subscriptions ({subscriptionPagination.totalCount || 0})</CardTitle>
                  <CardDescription>View and manage user subscription status</CardDescription>
                </div>
                <Button onClick={() => handleOpenActivateDialog()}>
                  <Plus className="mr-2 h-4 w-4" />
                  Activate Subscription
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Search and Filter */}
              <div className="flex flex-col lg:flex-row gap-4 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by name or phone..."
                    value={subscriptionSearch}
                    onChange={(e) => setSubscriptionSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={subscriptionStatusFilter} onValueChange={setSubscriptionStatusFilter}>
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
                  onClick={() => loadUserSubscriptions()}
                  disabled={loading}
                >
                  <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Start Date</TableHead>
                    <TableHead>End Date</TableHead>
                    <TableHead>Days Left</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {userSubscriptions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground">
                        No user subscriptions found
                      </TableCell>
                    </TableRow>
                  ) : (
                    userSubscriptions.map((sub) => {
                      const colors = planColors[sub.subscription.type] || planColors.basic;
                      return (
                        <TableRow key={sub._id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{sub.user?.name || 'N/A'}</div>
                              {sub.user?.phone && (
                                <div className="text-sm text-muted-foreground">{sub.user.phone}</div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge className={colors.badge}>
                              {sub.subscription.type}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={sub.subscription.isActive ? 'default' : 'secondary'}>
                              {sub.subscription.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {sub.subscription.startDate
                              ? new Date(sub.subscription.startDate).toLocaleDateString()
                              : '-'}
                          </TableCell>
                          <TableCell>
                            {sub.subscription.endDate
                              ? new Date(sub.subscription.endDate).toLocaleDateString()
                              : '-'}
                          </TableCell>
                          <TableCell>
                            {sub.daysRemaining !== null ? (
                              <Badge variant={sub.daysRemaining < 7 ? 'destructive' : 'outline'}>
                                {sub.daysRemaining} days
                              </Badge>
                            ) : '-'}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedSubscription(sub);
                                    setViewDetailsDialogOpen(true);
                                  }}
                                >
                                  <Eye className="mr-2 h-4 w-4" />
                                  View Details
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                {!sub.subscription.isActive && (
                                  <DropdownMenuItem
                                    onClick={() => handleOpenActivateDialog(
                                      sub.userId, 
                                      sub.user?.name || sub.user?.phone || 'User'
                                    )}
                                  >
                                    <Check className="mr-2 h-4 w-4" />
                                    Activate Subscription
                                  </DropdownMenuItem>
                                )}
                                {sub.subscription.isActive && (
                                  <DropdownMenuItem
                                    className="text-red-600"
                                    onClick={() => handleCancelUserSubscription(
                                      sub.userId, 
                                      sub.user?.name || sub.user?.phone || 'User'
                                    )}
                                  >
                                    <X className="mr-2 h-4 w-4" />
                                    Cancel Subscription
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>

              {/* Pagination */}
              {subscriptionPagination.totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-gray-600">
                    Showing {((subscriptionPagination.currentPage - 1) * subscriptionPagination.limit) + 1} to{' '}
                    {Math.min(subscriptionPagination.currentPage * subscriptionPagination.limit, subscriptionPagination.totalCount)} of{' '}
                    {subscriptionPagination.totalCount} results
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSubscriptionPage(p => Math.max(1, p - 1))}
                      disabled={!subscriptionPagination.hasPrev || loading}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSubscriptionPage(p => p + 1)}
                      disabled={!subscriptionPagination.hasNext || loading}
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

      {/* Plan Editor Dialog */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPlan ? 'Edit Plan' : 'Create New Plan'}</DialogTitle>
            <DialogDescription>
              {editingPlan ? 'Update subscription plan details' : 'Create a new subscription plan'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="planId">Plan Type</Label>
                <Select value={formData.planId} onValueChange={(v) => setFormData({...formData, planId: v})} disabled={!!editingPlan}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free">Free</SelectItem>
                    <SelectItem value="basic">Basic</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                    <SelectItem value="pro">Pro</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder="Premium"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="displayName">Display Name</Label>
                <Input
                  id="displayName"
                  value={formData.displayName}
                  onChange={(e) => setFormData({...formData, displayName: e.target.value})}
                  placeholder="Premium Plan"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Best for serious students"
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="priceINR">Price (INR)</Label>
                <Input
                  id="priceINR"
                  type="number"
                  value={formData.priceINR}
                  onChange={(e) => setFormData({...formData, priceINR: e.target.value})}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="durationValue">Duration</Label>
                <Input
                  id="durationValue"
                  type="number"
                  value={formData.durationValue}
                  onChange={(e) => setFormData({...formData, durationValue: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="durationUnit">Unit</Label>
                <Select value={formData.durationUnit} onValueChange={(v) => setFormData({...formData, durationUnit: v})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="day">Day</SelectItem>
                    <SelectItem value="week">Week</SelectItem>
                    <SelectItem value="month">Month</SelectItem>
                    <SelectItem value="year">Year</SelectItem>
                    <SelectItem value="lifetime">Lifetime</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="quizCredits">Quiz Credits (0 = unlimited)</Label>
                <Input
                  id="quizCredits"
                  type="number"
                  value={formData.quizCredits}
                  onChange={(e) => setFormData({...formData, quizCredits: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="dailyLimit">Daily Limit (0 = unlimited)</Label>
                <Input
                  id="dailyLimit"
                  type="number"
                  value={formData.dailyLimit}
                  onChange={(e) => setFormData({...formData, dailyLimit: e.target.value})}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="color">Color (Hex)</Label>
                <Input
                  id="color"
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData({...formData, color: e.target.value})}
                  placeholder="#4A90E2"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="icon">Icon Name</Label>
                <Input
                  id="icon"
                  type="text"
                  value={formData.icon}
                  onChange={(e) => setFormData({...formData, icon: e.target.value})}
                  placeholder="workspace-premium"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="order">Order</Label>
                <Input
                  id="order"
                  type="number"
                  value={formData.order}
                  onChange={(e) => setFormData({...formData, order: parseInt(e.target.value) || 0})}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="razorpayPlanId">Razorpay Plan ID</Label>
                <Input
                  id="razorpayPlanId"
                  type="text"
                  value={formData.razorpayPlanId}
                  onChange={(e) => setFormData({...formData, razorpayPlanId: e.target.value})}
                  placeholder="Optional"
                />
              </div>
            </div>

            {/* Ad-Free Experience Switch */}
            <div className="flex items-center space-x-2 border-t pt-4">
              <Switch
                id="adFreeExperience"
                checked={formData.adFreeExperience}
                onCheckedChange={(checked) => setFormData({...formData, adFreeExperience: checked})}
              />
              <Label htmlFor="adFreeExperience">Ad-Free Experience (Disable all ads for users with this subscription)</Label>
            </div>

            {/* Benefits Array */}
            <div className="space-y-2">
              <Label>Benefits</Label>
              {formData.benefits.length === 0 && (
                <p className="text-sm text-muted-foreground">No benefits listed. Click "Add Benefit" to add one.</p>
              )}
              {formData.benefits.map((benefit, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <Input
                    type="text"
                    value={benefit}
                    onChange={(e) => {
                      const newBenefits = [...formData.benefits];
                      newBenefits[index] = e.target.value;
                      setFormData({...formData, benefits: newBenefits});
                    }}
                    placeholder="e.g., 5 quiz generation credits"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      const newBenefits = formData.benefits.filter((_, i) => i !== index);
                      setFormData({...formData, benefits: newBenefits});
                    }}
                  >
                    <X className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setFormData({...formData, benefits: [...formData.benefits, '']})}
                className="mt-2"
              >
                <Plus className="h-4 w-4 mr-2" /> Add Benefit
              </Button>
            </div>

            {/* Striped Out Array */}
            <div className="space-y-2">
              <Label>Striped Out Features</Label>
              {formData.stripedOut.length === 0 && (
                <p className="text-sm text-muted-foreground">No striped out features listed. Click "Add Feature" to add one.</p>
              )}
              {formData.stripedOut.map((feature, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <Input
                    type="text"
                    value={feature}
                    onChange={(e) => {
                      const newStripedOut = [...formData.stripedOut];
                      newStripedOut[index] = e.target.value;
                      setFormData({...formData, stripedOut: newStripedOut});
                    }}
                    placeholder="e.g., No ad-free experience"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      const newStripedOut = formData.stripedOut.filter((_, i) => i !== index);
                      setFormData({...formData, stripedOut: newStripedOut});
                    }}
                  >
                    <X className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setFormData({...formData, stripedOut: [...formData.stripedOut, '']})}
                className="mt-2"
              >
                <Plus className="h-4 w-4 mr-2" /> Add Striped Out Feature
              </Button>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="popular"
                checked={formData.popular}
                onCheckedChange={(checked) => setFormData({...formData, popular: checked})}
              />
              <Label htmlFor="popular">Mark as Popular</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="recommended"
                checked={formData.recommended}
                onCheckedChange={(checked) => setFormData({...formData, recommended: checked})}
              />
              <Label htmlFor="recommended">Mark as Recommended</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData({...formData, isActive: checked})}
              />
              <Label htmlFor="isActive">Active</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSavePlan} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Activate Subscription Dialog */}
      <Dialog open={activateDialogOpen} onOpenChange={setActivateDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Activate Subscription</DialogTitle>
            <DialogDescription>
              {selectedUserName 
                ? `Activate subscription for ${selectedUserName}`
                : 'Activate subscription for a user'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            {/* User Selection (if not pre-selected) */}
            {!selectedUserId && (
              <div className="space-y-2">
                <Label htmlFor="userId">User ID or Phone Number</Label>
                <Input
                  id="userId"
                  placeholder="Enter user ID or phone number"
                  value={selectedUserId || ''}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                />
              </div>
            )}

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
                  {plans.filter(p => p.isActive).map((plan) => (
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
            <Button variant="outline" onClick={() => setActivateDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleActivateSubscription} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Activating...
                </>
              ) : (
                <>
                  <Check className="mr-2 h-4 w-4" />
                  Activate Subscription
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Subscription Details Dialog */}
      <Dialog open={viewDetailsDialogOpen} onOpenChange={setViewDetailsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Subscription Details</DialogTitle>
            <DialogDescription>
              Complete information about the user's subscription
            </DialogDescription>
          </DialogHeader>
          
          {selectedSubscription && (
            <div className="space-y-6 py-4">
              {/* User Information */}
              <div className="space-y-2">
                <Label className="text-base font-semibold">User Information</Label>
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                  <div>
                    <p className="text-sm text-muted-foreground">Name</p>
                    <p className="font-medium">{selectedSubscription.user?.name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Phone</p>
                    <p className="font-medium">{selectedSubscription.user?.phone || 'N/A'}</p>
                  </div>
                  {selectedSubscription.user?.email && (
                    <div>
                      <p className="text-sm text-muted-foreground">Email</p>
                      <p className="font-medium">{selectedSubscription.user.email}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-muted-foreground">User ID</p>
                    <p className="font-medium text-xs">{selectedSubscription.userId}</p>
                  </div>
                </div>
              </div>

              {/* Subscription Information */}
              <div className="space-y-2">
                <Label className="text-base font-semibold">Subscription Information</Label>
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                  <div>
                    <p className="text-sm text-muted-foreground">Plan</p>
                    <Badge className={planColors[selectedSubscription.subscription?.type]?.badge || 'bg-gray-500'}>
                      {selectedSubscription.subscription?.type || 'N/A'}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    <Badge variant={selectedSubscription.subscription?.isActive ? 'default' : 'secondary'}>
                      {selectedSubscription.subscription?.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Start Date</p>
                    <p className="font-medium">
                      {selectedSubscription.subscription?.startDate
                        ? new Date(selectedSubscription.subscription.startDate).toLocaleString()
                        : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">End Date</p>
                    <p className="font-medium">
                      {selectedSubscription.subscription?.endDate
                        ? new Date(selectedSubscription.subscription.endDate).toLocaleString()
                        : 'N/A'}
                    </p>
                  </div>
                  {selectedSubscription.daysRemaining !== null && (
                    <div>
                      <p className="text-sm text-muted-foreground">Days Remaining</p>
                      <Badge variant={selectedSubscription.daysRemaining < 7 ? 'destructive' : 'outline'}>
                        {selectedSubscription.daysRemaining} days
                      </Badge>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-muted-foreground">Auto Renew</p>
                    <p className="font-medium">
                      {selectedSubscription.subscription?.autoRenew ? 'Yes' : 'No'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Wallet Information */}
              <div className="space-y-2">
                <Label className="text-base font-semibold">Wallet Information</Label>
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                  <div>
                    <p className="text-sm text-muted-foreground">Coins</p>
                    <p className="font-medium">{selectedSubscription.coins || 0}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Quiz Credits</p>
                    <p className="font-medium">{selectedSubscription.quizGenerationCredits || 0}</p>
                  </div>
                </div>
              </div>

              {/* Additional Details */}
              {(selectedSubscription.subscription?.activatedBy || 
                selectedSubscription.subscription?.activationReason ||
                selectedSubscription.subscription?.previousPlan) && (
                <div className="space-y-2">
                  <Label className="text-base font-semibold">Additional Details</Label>
                  <div className="p-4 bg-muted rounded-lg space-y-2">
                    {selectedSubscription.subscription?.activatedBy && (
                      <div>
                        <p className="text-sm text-muted-foreground">Activated By</p>
                        <p className="font-medium">{selectedSubscription.subscription.activatedBy}</p>
                      </div>
                    )}
                    {selectedSubscription.subscription?.activationReason && (
                      <div>
                        <p className="text-sm text-muted-foreground">Activation Reason</p>
                        <p className="font-medium">{selectedSubscription.subscription.activationReason}</p>
                      </div>
                    )}
                    {selectedSubscription.subscription?.previousPlan && (
                      <div>
                        <p className="text-sm text-muted-foreground">Previous Plan</p>
                        <p className="font-medium">{selectedSubscription.subscription.previousPlan}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setViewDetailsDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
