'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../components/ui/card';
import QuizCreditsManager from '../../../components/wallets/QuizCreditsManager';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../../../components/ui/dialog';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import { Progress } from '../../../components/ui/progress';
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
  Wallet,
  Coins,
  CreditCard,
  TrendingUp,
  TrendingDown,
  Users,
  Calendar,
  Award,
  Gift,
  DollarSign,
  Lock,
  Unlock
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';

export default function WalletsPage() {
  const { data: session } = useSession();
  
  // State
  const [wallets, setWallets] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [summary, setSummary] = useState({});
  
  // Filters
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [sortBy, setSortBy] = useState('coins');
  const [page, setPage] = useState(1);

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [adjustDialogOpen, setAdjustDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState(null);

  // Form data
  const [newWalletData, setNewWalletData] = useState({
    userId: '',
    initialBalance: 0
  });

  const [adjustmentData, setAdjustmentData] = useState({
    amount: 0,
    quizCredits: 0,
    type: 'credit',
    reason: ''
  });

  // Tab configuration
  const tabConfig = [
    {
      value: 'all',
      label: 'All Wallets',
      icon: Wallet,
      description: 'View all user wallets'
    },
    {
      value: 'active',
      label: 'Active',
      icon: TrendingUp,
      description: 'Active wallets with positive balance'
    },
    {
      value: 'high_balance',
      label: 'High Balance',
      icon: Award,
      description: 'Wallets with high coin balance'
    },
    {
      value: 'subscription',
      label: 'Subscribed',
      icon: CreditCard,
      description: 'Users with active subscriptions'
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

  // Get filtered wallets for current tab
  const getFilteredWallets = () => {
    switch (activeTab) {
      case 'all':
        return wallets;
      case 'active':
        return wallets.filter(wallet => wallet.coins > 0 || wallet.quizGenerationCredits > 0);
      case 'high_balance':
        return wallets.filter(wallet => wallet.coins >= 1000);
      case 'subscription':
        return wallets.filter(wallet => wallet.subscription?.isActive);
      default:
        return wallets;
    }
  };

  // Get tab stats
  const getTabStats = (tabValue) => {
    switch (tabValue) {
      case 'all':
        return {
          total: summary.totalWallets || 0,
          amount: summary.totalCoins || 0
        };
      case 'active':
        const activeWallets = wallets.filter(w => w.coins > 0 || w.quizGenerationCredits > 0);
        return {
          total: activeWallets.length,
          amount: activeWallets.reduce((sum, w) => sum + w.coins, 0)
        };
      case 'high_balance':
        const highBalanceWallets = wallets.filter(w => w.coins >= 1000);
        return {
          total: highBalanceWallets.length,
          amount: highBalanceWallets.reduce((sum, w) => sum + w.coins, 0)
        };
      case 'subscription':
        const subscribedWallets = wallets.filter(w => w.subscription?.isActive);
        return {
          total: subscribedWallets.length,
          amount: subscribedWallets.reduce((sum, w) => sum + w.coins, 0)
        };
      default:
        return { total: 0, amount: 0 };
    }
  };

  // Fetch users for dropdowns
  const fetchUsers = async () => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/users?limit=1000');
      const data = await response.json();
      if (data.success) {
        setUsers(data.data.users);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  // Fetch wallets
  const fetchWallets = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        search,
        sortBy,
        sortOrder: 'desc'
      });

      const response = await makeAuthenticatedRequest(`/api/admin/wallets?${params}`);
      const data = await response.json();

      if (data.success) {
        setWallets(data.data.wallets);
        setPagination(data.data.pagination);
        setSummary(data.data.summary);
      }
    } catch (error) {
      console.error('Error fetching wallets:', error);
    } finally {
      setLoading(false);
    }
  };

  // Create wallet
  const handleCreateWallet = async () => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/wallets', {
        method: 'POST',
        body: JSON.stringify(newWalletData)
      });

      const result = await response.json();
      if (result.success) {
        setCreateDialogOpen(false);
        setNewWalletData({
          userId: '',
          initialBalance: 0
        });
        fetchWallets();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error creating wallet:', error);
      alert('Failed to create wallet');
    }
  };

  // View wallet details
  const handleViewWallet = (wallet) => {
    setSelectedWallet(wallet);
    setViewDialogOpen(true);
  };

  // Adjust wallet balance
  const handleAdjustWallet = (wallet) => {
    setSelectedWallet(wallet);
    setAdjustmentData({
      amount: 0,
      quizCredits: 0,
      type: 'credit',
      reason: ''
    });
    setAdjustDialogOpen(true);
  };

  // Submit wallet adjustment
  const handleSubmitAdjustment = async () => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/wallets', {
        method: 'PATCH',
        body: JSON.stringify({
          walletId: selectedWallet._id,
          action: 'adjust-balance',
          data: adjustmentData
        })
      });

      const result = await response.json();
      if (result.success) {
        setAdjustDialogOpen(false);
        setSelectedWallet(null);
        fetchWallets();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error adjusting wallet:', error);
      alert('Failed to adjust wallet');
    }
  };

  // Wallet action handler
  const handleWalletAction = async (walletId, action, data = {}) => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/wallets', {
        method: 'PATCH',
        body: JSON.stringify({ walletId, action, data })
      });

      const result = await response.json();
      if (result.success) {
        fetchWallets();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error updating wallet:', error);
      alert('Failed to update wallet');
    }
  };

  // Delete wallet
  const handleDeleteWallet = async (walletId) => {
    if (!confirm('Are you sure you want to delete this wallet? This action cannot be undone.')) return;

    try {
      const response = await makeAuthenticatedRequest(`/api/admin/wallets?id=${walletId}`, {
        method: 'DELETE'
      });

      const result = await response.json();
      if (result.success) {
        fetchWallets();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error deleting wallet:', error);
      alert('Failed to delete wallet');
    }
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat().format(amount || 0);
  };

  // Reset to first page when tab changes
  const handleTabChange = (value) => {
    setActiveTab(value);
    setPage(1);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    fetchWallets();
  }, [page, search, sortBy, activeTab]);

  // Filter wallets for current tab
  const filteredWallets = getFilteredWallets();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Wallets</h1>
          <p className="text-gray-600 mt-1">
            Manage user wallets and balances
          </p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Wallet
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Create New Wallet</DialogTitle>
              <DialogDescription>
                Create a new wallet for a user
              </DialogDescription>
            </DialogHeader>
            <WalletForm 
              data={newWalletData}
              setData={setNewWalletData}
              onSubmit={handleCreateWallet}
              onCancel={() => setCreateDialogOpen(false)}
              users={users}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Global Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Total Wallets</p>
                <p className="text-2xl font-bold text-gray-900">{summary.totalWallets || 0}</p>
              </div>
              <Wallet className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Total Coins</p>
                <p className="text-2xl font-bold text-gray-900">{formatCurrency(summary.totalCoins)}</p>
              </div>
              <Coins className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Total Quiz Credits</p>
                <p className="text-2xl font-bold text-gray-900">{formatCurrency(summary.totalQuizCredits || 0)}</p>
              </div>
              <Award className="h-8 w-8 text-blue-600" />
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
                placeholder="Search by user name, phone, or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="coins">Sort by Coins</SelectItem>
                <SelectItem value="quizGenerationCredits">Sort by Quiz Credits</SelectItem>
                <SelectItem value="createdAt">Sort by Created Date</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => fetchWallets()}
              disabled={loading}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for Wallet Categories */}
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
            {/* Wallets Table for this tab */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {tab.label} ({filteredWallets.length})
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
                ) : filteredWallets.length === 0 ? (
                  <div className="text-center py-8">
                    <tab.icon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No {tab.label.toLowerCase()} found
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {search ? 'Try adjusting your search terms.' : `No ${tab.label.toLowerCase()} available yet.`}
                    </p>
                    {!search && (
                      <Button onClick={() => setCreateDialogOpen(true)}>
                        <Plus className="mr-2 h-4 w-4" />
                        Create Wallet
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead>Coins</TableHead>
                          <TableHead>Quiz Credits</TableHead>
                          <TableHead>Subscription</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredWallets.map((wallet) => {
                          // Calculate total balance (coins + quiz credits)
                          const totalBalance = (wallet.coins || 0) + (wallet.quizGenerationCredits || 0);
                          
                          return (
                            <TableRow key={wallet._id}>
                              <TableCell>
                                <div>
                                  <div className="font-medium text-gray-900">
                                    {wallet.userId?.name || 'Unknown User'}
                                  </div>
                                  <div className="text-sm text-gray-500">
                                    {wallet.userId?.phone || wallet.userId?.email}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  <Coins className="h-4 w-4 text-yellow-600" />
                                  <span className="font-medium">{formatCurrency(wallet.coins)}</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  <Award className="h-4 w-4 text-blue-600" />
                                  <span className="font-medium">{formatCurrency(wallet.quizGenerationCredits)}</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                {wallet.subscription?.isActive ? (
                                  <Badge variant="default">
                                    <CreditCard className="h-3 w-3 mr-1" />
                                    {wallet.subscription.type}
                                  </Badge>
                                ) : (
                                  <Badge variant="secondary">Free</Badge>
                                )}
                              </TableCell>
                              <TableCell>
                                <Badge variant={wallet.isActive ? 'default' : 'destructive'}>
                                  {wallet.isActive ? 'Active' : 'Frozen'}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-sm text-gray-600">
                                {formatDate(wallet.createdAt)}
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
                                    <DropdownMenuItem onClick={() => handleViewWallet(wallet)}>
                                      <Eye className="mr-2 h-4 w-4" />
                                      View Details
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleAdjustWallet(wallet)}>
                                      <Edit className="mr-2 h-4 w-4" />
                                      Adjust Balance
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => handleWalletAction(wallet._id, wallet.isActive ? 'freeze-wallet' : 'unfreeze-wallet')}>
                                      {wallet.isActive ? (
                                        <>
                                          <Lock className="mr-2 h-4 w-4" />
                                          Freeze Wallet
                                        </>
                                      ) : (
                                        <>
                                          <Unlock className="mr-2 h-4 w-4" />
                                          Unfreeze Wallet
                                        </>
                                      )}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleWalletAction(wallet._id, 'reset-wallet')}>
                                      <TrendingDown className="mr-2 h-4 w-4" />
                                      Reset Wallet
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    {totalBalance === 0 && (
                                      <DropdownMenuItem 
                                        className="text-red-600"
                                        onClick={() => handleDeleteWallet(wallet._id)}
                                      >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Delete Wallet
                                      </DropdownMenuItem>
                                    )}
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

      {/* View Wallet Details Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Wallet Details</DialogTitle>
            <DialogDescription>
              Detailed information about this wallet
            </DialogDescription>
          </DialogHeader>
          {selectedWallet && (
            <WalletDetailsView 
              wallet={selectedWallet}
              onRefresh={fetchWallets}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Adjust Wallet Dialog */}
      <Dialog open={adjustDialogOpen} onOpenChange={setAdjustDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Adjust Wallet Balance</DialogTitle>
            <DialogDescription>
              Adjust the balance for {selectedWallet?.userId?.name}'s wallet
            </DialogDescription>
          </DialogHeader>
          <WalletAdjustmentForm 
            data={adjustmentData}
            setData={setAdjustmentData}
            onSubmit={handleSubmitAdjustment}
            onCancel={() => setAdjustDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function WalletForm({ data, setData, onSubmit, onCancel, users }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>User *</Label>
        <Select 
          value={data.userId} 
          onValueChange={(value) => setData(prev => ({ ...prev, userId: value }))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select user" />
          </SelectTrigger>
          <SelectContent>
            {users.map(user => (
              <SelectItem key={user._id} value={user._id}>
                {user.name} ({user.phone})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Initial Coins</Label>
        <Input
          type="number"
          value={data.initialBalance}
          onChange={(e) => setData(prev => ({ ...prev, initialBalance: parseInt(e.target.value) || 0 }))}
          min="0"
          placeholder="Enter initial coins (optional)"
        />
        <p className="text-xs text-gray-500">
          New wallets start with 0 coins by default
        </p>
      </div>

      <div className="rounded-lg bg-blue-50 border border-blue-200 p-3">
        <p className="text-sm text-blue-800">
          <strong>Note:</strong> Quiz Generation Credits can be added after wallet creation using the Quiz Credits Manager.
        </p>
      </div>

      <div className="flex justify-end space-x-2 pt-4 border-t">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={onSubmit}>
          Create Wallet
        </Button>
      </div>
    </div>
  );
}

function WalletAdjustmentForm({ data, setData, onSubmit, onCancel }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Adjustment Type *</Label>
        <Select 
          value={data.type} 
          onValueChange={(value) => setData(prev => ({ ...prev, type: value }))}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="credit">Credit (Add to wallet)</SelectItem>
            <SelectItem value="debit">Debit (Remove from wallet)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Coins Amount</Label>
        <Input
          type="number"
          value={data.amount}
          onChange={(e) => setData(prev => ({ ...prev, amount: parseInt(e.target.value) || 0 }))}
          min="0"
          placeholder="Enter coins amount"
        />
        <p className="text-xs text-gray-500">
          Adjust the user's coin balance
        </p>
      </div>

      <div className="space-y-2">
        <Label>Quiz Generation Credits</Label>
        <Input
          type="number"
          value={data.quizCredits}
          onChange={(e) => setData(prev => ({ ...prev, quizCredits: parseInt(e.target.value) || 0 }))}
          min="0"
          placeholder="Enter quiz credits amount"
        />
        <p className="text-xs text-gray-500">
          Adjust the user's quiz generation credits
        </p>
      </div>

      <div className="space-y-2">
        <Label>Reason *</Label>
        <Textarea
          value={data.reason}
          onChange={(e) => setData(prev => ({ ...prev, reason: e.target.value }))}
          placeholder="Enter reason for adjustment..."
          rows={3}
          required
        />
      </div>

      <div className="rounded-lg bg-amber-50 border border-amber-200 p-3">
        <p className="text-sm text-amber-800">
          <strong>💡 Tip:</strong> You can adjust coins and quiz credits separately or together in the same transaction.
        </p>
      </div>

      <div className="flex justify-end space-x-2 pt-4 border-t">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={onSubmit}>
          Apply Adjustment
        </Button>
      </div>
    </div>
  );
}

function WalletDetailsView({ wallet, onRefresh }) {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat().format(amount || 0);
  };

  const handleCreditsUpdate = async (newBalance) => {
    // Refresh wallet data
    if (onRefresh) {
      await onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      {/* Basic Info */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-sm font-medium text-gray-600">User</Label>
          <p className="text-sm font-medium">{wallet.userId?.name || 'Unknown'}</p>
          <p className="text-xs text-gray-500">{wallet.userId?.phone || wallet.userId?.email}</p>
        </div>
        <div>
          <Label className="text-sm font-medium text-gray-600">Status</Label>
          <Badge variant={wallet.isActive ? 'default' : 'destructive'}>
            {wallet.isActive ? 'Active' : 'Frozen'}
          </Badge>
        </div>
      </div>

      {/* Balances */}
      <div>
        <Label className="text-sm font-medium text-gray-600">Current Balances</Label>
        <div className="mt-2 grid grid-cols-2 gap-4">
          <div className="text-center p-3 bg-yellow-50 rounded-lg">
            <Coins className="h-6 w-6 text-yellow-600 mx-auto mb-1" />
            <p className="text-lg font-bold">{formatCurrency(wallet.coins)}</p>
            <p className="text-xs text-gray-600">Coins</p>
          </div>
          <div className="text-center p-3 bg-blue-50 rounded-lg">
            <Award className="h-6 w-6 text-blue-600 mx-auto mb-1" />
            <p className="text-lg font-bold">{formatCurrency(wallet.quizGenerationCredits)}</p>
            <p className="text-xs text-gray-600">Quiz Credits</p>
          </div>
        </div>
      </div>

      {/* Lifetime Stats */}
      <div>
        <Label className="text-sm font-medium text-gray-600">Lifetime Statistics</Label>
        <div className="mt-2 grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-600">Total Earned</p>
            <p className="font-medium">
              {formatCurrency(wallet.totalEarned?.coins || 0)} coins
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Total Spent</p>
            <p className="font-medium">
              {formatCurrency(wallet.totalSpent?.coins || 0)} coins
            </p>
          </div>
        </div>
      </div>

      {/* Subscription */}
      {wallet.subscription && (
        <div>
          <Label className="text-sm font-medium text-gray-600">Subscription</Label>
          <div className="mt-2 space-y-2">
            <div className="flex items-center space-x-2">
              <Badge variant={wallet.subscription.isActive ? 'default' : 'secondary'}>
                {wallet.subscription.type}
              </Badge>
              {wallet.subscription.isActive && (
                <Badge variant="outline">Active</Badge>
              )}
            </div>
            {wallet.subscription.endDate && (
              <p className="text-sm text-gray-600">
                Expires: {formatDate(wallet.subscription.endDate)}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Dates */}
      <div className="grid grid-cols-1 gap-4">
        <div>
          <Label className="text-sm font-medium text-gray-600">Created At</Label>
          <p className="text-sm">{formatDate(wallet.createdAt)}</p>
        </div>
        <div>
          <Label className="text-sm font-medium text-gray-600">Last Updated</Label>
          <p className="text-sm">{formatDate(wallet.updatedAt)}</p>
        </div>
      </div>

      {/* Quiz Credits Manager */}
      <div className="border-t pt-6">
        <Label className="text-sm font-medium text-gray-600 mb-4 block">Manage Quiz Generation Credits</Label>
        <QuizCreditsManager 
          userId={wallet.userId?._id || wallet.userId}
          userName={wallet.userId?.name}
          currentBalance={wallet.quizGenerationCredits || 0}
          onUpdate={handleCreditsUpdate}
        />
      </div>
    </div>
  );
} 