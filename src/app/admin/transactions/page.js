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
import { 
  Plus,
  Search,
  RefreshCw,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Loader2,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Coins,
  CreditCard,
  Calendar,
  User,
  Award,
  Gift,
  Video,
  Users,
  Gamepad2,
  Receipt,
  FileText
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';

export default function TransactionsPage() {
  const { data: session } = useSession();
  
  // State
  const [transactions, setTransactions] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [summary, setSummary] = useState({});
  
  // Filters
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  // Form data
  const [newTransactionData, setNewTransactionData] = useState({
    userId: '',
    type: 'admin_adjustment',
    direction: 'credit',
    amount: {
      coins: 0,
      credits: 0,
      quizCredits: 0
    },
    description: '',
    metadata: {}
  });

  // Transaction types configuration
  const transactionTypes = [
    // Earning types
    { value: 'quiz_reward', label: 'Quiz Reward', icon: Award, color: 'bg-green-100 text-green-800', direction: 'credit' },
    { value: 'video_watch', label: 'Video Watch', icon: Video, color: 'bg-blue-100 text-blue-800', direction: 'credit' },
    { value: 'referral_bonus', label: 'Referral Bonus', icon: Users, color: 'bg-purple-100 text-purple-800', direction: 'credit' },
    { value: 'daily_bonus', label: 'Daily Bonus', icon: Gift, color: 'bg-orange-100 text-orange-800', direction: 'credit' },
    { value: 'subscription_bonus', label: 'Subscription Bonus', icon: CreditCard, color: 'bg-yellow-100 text-yellow-800', direction: 'credit' },
    // Spending types
    { value: 'quiz_generation', label: 'Quiz Generation', icon: Gamepad2, color: 'bg-red-100 text-red-800', direction: 'debit' },
    { value: 'quiz_enrollment', label: 'Quiz Enrollment', icon: Receipt, color: 'bg-pink-100 text-pink-800', direction: 'debit' },
    { value: 'subscription_purchase', label: 'Subscription Purchase', icon: CreditCard, color: 'bg-indigo-100 text-indigo-800', direction: 'debit' },
    // Other types
    { value: 'admin_adjustment', label: 'Admin Adjustment', icon: User, color: 'bg-gray-100 text-gray-800', direction: 'both' },
    { value: 'refund', label: 'Refund', icon: FileText, color: 'bg-cyan-100 text-cyan-800', direction: 'credit' }
  ];

  // Tab configuration
  const tabConfig = [
    {
      value: 'all',
      label: 'All Transactions',
      icon: DollarSign,
      description: 'View all transactions'
    },
    {
      value: 'credit',
      label: 'Credits',
      icon: TrendingUp,
      description: 'Incoming transactions'
    },
    {
      value: 'debit',
      label: 'Debits',
      icon: TrendingDown,
      description: 'Outgoing transactions'
    },
    {
      value: 'today',
      label: 'Today',
      icon: Calendar,
      description: 'Today\'s transactions'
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

  // Get filtered transactions for current tab
  const getFilteredTransactions = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    switch (activeTab) {
      case 'all':
        return transactions;
      case 'credit':
        return transactions.filter(tx => tx.direction === 'credit');
      case 'debit':
        return transactions.filter(tx => tx.direction === 'debit');
      case 'today':
        return transactions.filter(tx => {
          const txDate = new Date(tx.createdAt);
          return txDate >= today && txDate < tomorrow;
        });
      default:
        return transactions;
    }
  };

  // Get tab stats
  const getTabStats = (tabValue) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    switch (tabValue) {
      case 'all':
        return {
          total: summary.totalTransactions || 0,
          amount: summary.totalAmount || 0
        };
      case 'credit':
        return {
          total: transactions.filter(tx => tx.direction === 'credit').length,
          amount: transactions.filter(tx => tx.direction === 'credit').reduce((sum, tx) => sum + (tx.amount?.coins || 0), 0)
        };
      case 'debit':
        return {
          total: transactions.filter(tx => tx.direction === 'debit').length,
          amount: transactions.filter(tx => tx.direction === 'debit').reduce((sum, tx) => sum + (tx.amount?.coins || 0), 0)
        };
      case 'today':
        const todayTxs = transactions.filter(tx => {
          const txDate = new Date(tx.createdAt);
          return txDate >= today && txDate < tomorrow;
        });
        return {
          total: todayTxs.length,
          amount: todayTxs.reduce((sum, tx) => sum + (tx.amount?.coins || 0), 0)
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

  // Fetch transactions
  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        search,
        userId: userFilter === 'all' ? '' : userFilter,
        type: typeFilter,
        status: statusFilter
      });

      const response = await makeAuthenticatedRequest(`/api/admin/transactions?${params}`);
      const data = await response.json();

      if (data.success) {
        setTransactions(data.data.transactions);
        setPagination(data.data.pagination);
        setSummary(data.data.summary);
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  // Create transaction
  const handleCreateTransaction = async () => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/transactions', {
        method: 'POST',
        body: JSON.stringify(newTransactionData)
      });

      const result = await response.json();
      if (result.success) {
        setCreateDialogOpen(false);
        setNewTransactionData({
          userId: '',
          type: 'admin_adjustment',
          direction: 'credit',
          amount: { coins: 0, credits: 0, quizCredits: 0 },
          description: '',
          metadata: {}
        });
        fetchTransactions();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error creating transaction:', error);
      alert('Failed to create transaction');
    }
  };

  // View transaction details
  const handleViewTransaction = (transaction) => {
    setSelectedTransaction(transaction);
    setViewDialogOpen(true);
  };

  // Transaction action handler
  const handleTransactionAction = async (transactionId, action, data = {}) => {
    try {
      const response = await makeAuthenticatedRequest('/api/admin/transactions', {
        method: 'PATCH',
        body: JSON.stringify({ transactionId, action, data })
      });

      const result = await response.json();
      if (result.success) {
        fetchTransactions();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error updating transaction:', error);
      alert('Failed to update transaction');
    }
  };

  // Delete transaction
  const handleDeleteTransaction = async (transactionId) => {
    if (!confirm('Are you sure you want to delete this transaction? This action cannot be undone.')) return;

    try {
      const response = await makeAuthenticatedRequest(`/api/admin/transactions?id=${transactionId}`, {
        method: 'DELETE'
      });

      const result = await response.json();
      if (result.success) {
        fetchTransactions();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error('Error deleting transaction:', error);
      alert('Failed to delete transaction');
    }
  };

  // Get type configuration
  const getTypeConfig = (type) => {
    return transactionTypes.find(t => t.value === type) || transactionTypes[0];
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  // Format amount
  const formatAmount = (amount) => {
    if (!amount) return '0';
    const parts = [];
    if (amount.coins > 0) parts.push(`${amount.coins} coins`);
    if (amount.credits > 0) parts.push(`${amount.credits} credits`);
    if (amount.quizCredits > 0) parts.push(`${amount.quizCredits} quiz credits`);
    return parts.length > 0 ? parts.join(', ') : '0';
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
    fetchTransactions();
  }, [page, search, userFilter, typeFilter, statusFilter, activeTab]);

  // Filter transactions for current tab
  const filteredTransactions = getFilteredTransactions();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Transactions</h1>
          <p className="text-gray-600 mt-1">
            Manage user transactions and financial records
          </p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Transaction
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Transaction</DialogTitle>
              <DialogDescription>
                Add a new transaction for a user
              </DialogDescription>
            </DialogHeader>
            <TransactionForm 
              data={newTransactionData}
              setData={setNewTransactionData}
              onSubmit={handleCreateTransaction}
              onCancel={() => setCreateDialogOpen(false)}
              users={users}
              transactionTypes={transactionTypes}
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
                <p className="text-sm text-gray-600 font-medium">Total Transactions</p>
                <p className="text-2xl font-bold text-gray-900">{summary.totalTransactions || 0}</p>
              </div>
              <DollarSign className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Successful</p>
                <p className="text-2xl font-bold text-gray-900">{summary.successfulTransactions || 0}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Total Amount</p>
                <p className="text-2xl font-bold text-gray-900">{summary.totalAmount || 0}</p>
              </div>
              <Coins className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Today's Count</p>
                <p className="text-2xl font-bold text-gray-900">{summary.todayTransactions || 0}</p>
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
                placeholder="Search by user, description, or transaction ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={userFilter} onValueChange={setUserFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filter by user" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                {users.map(user => (
                  <SelectItem key={user._id} value={user._id}>
                    {user.name} ({user.phone})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Transaction type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {transactionTypes.map(type => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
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
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => fetchTransactions()}
              disabled={loading}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for Transaction Types */}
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
            {/* Transactions Table for this tab */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {tab.label} ({filteredTransactions.length})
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
                ) : filteredTransactions.length === 0 ? (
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
                        Add Transaction
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Direction</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredTransactions.map((transaction) => {
                          const typeConfig = getTypeConfig(transaction.type);
                          return (
                            <TableRow key={transaction._id}>
                              <TableCell>
                                <div>
                                  <div className="font-medium text-gray-900">
                                    {transaction.userId?.name || 'Unknown User'}
                                  </div>
                                  <div className="text-sm text-gray-500">
                                    {transaction.userId?.phone || transaction.userId?.email}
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
                                <div className="text-sm">
                                  {formatAmount(transaction.amount)}
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant={transaction.direction === 'credit' ? 'default' : 'destructive'}>
                                  {transaction.direction === 'credit' ? (
                                    <TrendingUp className="h-3 w-3 mr-1" />
                                  ) : (
                                    <TrendingDown className="h-3 w-3 mr-1" />
                                  )}
                                  {transaction.direction}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <div className="max-w-xs truncate text-sm">
                                  {transaction.description}
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge 
                                  variant={
                                    transaction.status === 'completed' ? 'default' : 
                                    transaction.status === 'pending' ? 'secondary' : 'destructive'
                                  }
                                >
                                  {transaction.status}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-sm text-gray-600">
                                {formatDate(transaction.createdAt)}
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
                                    <DropdownMenuItem onClick={() => handleViewTransaction(transaction)}>
                                      <Eye className="mr-2 h-4 w-4" />
                                      View Details
                                    </DropdownMenuItem>
                                    {transaction.status !== 'completed' && (
                                      <DropdownMenuItem onClick={() => handleTransactionAction(transaction._id, 'update-status', { status: 'completed' })}>
                                        <TrendingUp className="mr-2 h-4 w-4" />
                                        Mark Complete
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    {transaction.status !== 'completed' && (
                                      <DropdownMenuItem 
                                        className="text-red-600"
                                        onClick={() => handleDeleteTransaction(transaction._id)}
                                      >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Delete Transaction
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

      {/* View Transaction Details Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>
              Detailed information about this transaction
            </DialogDescription>
          </DialogHeader>
          {selectedTransaction && (
            <TransactionDetailsView transaction={selectedTransaction} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TransactionForm({ data, setData, onSubmit, onCancel, users, transactionTypes }) {
  return (
    <div className="space-y-6 max-h-[70vh] overflow-y-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
          <Label>Transaction Type *</Label>
          <Select 
            value={data.type} 
            onValueChange={(value) => {
              const typeConfig = transactionTypes.find(t => t.value === value);
              setData(prev => ({ 
                ...prev, 
                type: value,
                direction: typeConfig?.direction === 'both' ? prev.direction : typeConfig?.direction || 'credit'
              }));
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              {transactionTypes.map(type => (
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
          <Label>Direction *</Label>
          <Select 
            value={data.direction} 
            onValueChange={(value) => setData(prev => ({ ...prev, direction: value }))}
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
      </div>

      {/* Amount fields */}
      <div className="space-y-4">
        <h4 className="font-medium">Amount</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Coins</Label>
            <Input
              type="number"
              value={data.amount.coins}
              onChange={(e) => setData(prev => ({ 
                ...prev, 
                amount: { ...prev.amount, coins: parseInt(e.target.value) || 0 } 
              }))}
              min="0"
            />
          </div>

          <div className="space-y-2">
            <Label>Credits</Label>
            <Input
              type="number"
              value={data.amount.credits}
              onChange={(e) => setData(prev => ({ 
                ...prev, 
                amount: { ...prev.amount, credits: parseInt(e.target.value) || 0 } 
              }))}
              min="0"
            />
          </div>

          <div className="space-y-2">
            <Label>Quiz Credits</Label>
            <Input
              type="number"
              value={data.amount.quizCredits}
              onChange={(e) => setData(prev => ({ 
                ...prev, 
                amount: { ...prev.amount, quizCredits: parseInt(e.target.value) || 0 } 
              }))}
              min="0"
            />
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label>Description *</Label>
        <Textarea
          value={data.description}
          onChange={(e) => setData(prev => ({ ...prev, description: e.target.value }))}
          placeholder="Enter transaction description..."
          rows={3}
          required
        />
      </div>

      <div className="flex justify-end space-x-2 pt-4 border-t">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={onSubmit}>
          Create Transaction
        </Button>
      </div>
    </div>
  );
}

function TransactionDetailsView({ transaction }) {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const formatAmount = (amount) => {
    if (!amount) return 'None';
    const parts = [];
    if (amount.coins > 0) parts.push(`${amount.coins} coins`);
    if (amount.credits > 0) parts.push(`${amount.credits} credits`);
    if (amount.quizCredits > 0) parts.push(`${amount.quizCredits} quiz credits`);
    return parts.length > 0 ? parts.join(', ') : 'None';
  };

  return (
    <div className="space-y-6">
      {/* Basic Info */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-sm font-medium text-gray-600">User</Label>
          <p className="text-sm font-medium">{transaction.userId?.name || 'Unknown'}</p>
          <p className="text-xs text-gray-500">{transaction.userId?.phone || transaction.userId?.email}</p>
        </div>
        <div>
          <Label className="text-sm font-medium text-gray-600">Type</Label>
          <p className="text-sm font-medium">{transaction.type}</p>
        </div>
        <div>
          <Label className="text-sm font-medium text-gray-600">Direction</Label>
          <Badge variant={transaction.direction === 'credit' ? 'default' : 'destructive'}>
            {transaction.direction}
          </Badge>
        </div>
        <div>
          <Label className="text-sm font-medium text-gray-600">Status</Label>
          <Badge variant={transaction.status === 'completed' ? 'default' : 'secondary'}>
            {transaction.status}
          </Badge>
        </div>
      </div>

      {/* Amount */}
      <div>
        <Label className="text-sm font-medium text-gray-600">Amount</Label>
        <p className="text-lg font-bold">{formatAmount(transaction.amount)}</p>
      </div>

      {/* Description */}
      <div>
        <Label className="text-sm font-medium text-gray-600">Description</Label>
        <p className="text-sm">{transaction.description}</p>
      </div>

      {/* Timing */}
      <div className="grid grid-cols-1 gap-4">
        <div>
          <Label className="text-sm font-medium text-gray-600">Created At</Label>
          <p className="text-sm">{formatDate(transaction.createdAt)}</p>
        </div>
      </div>

      {/* Related Info */}
      {transaction.relatedTo && Object.keys(transaction.relatedTo).length > 0 && (
        <div>
          <Label className="text-sm font-medium text-gray-600">Related To</Label>
          <div className="mt-2 space-y-2 text-sm">
            {transaction.relatedTo.quizId && (
              <div>Quiz ID: {transaction.relatedTo.quizId}</div>
            )}
            {transaction.relatedTo.subscriptionId && (
              <div>Subscription ID: {transaction.relatedTo.subscriptionId}</div>
            )}
          </div>
        </div>
      )}

      {/* Payment Info */}
      {transaction.payment && transaction.payment.gateway && (
        <div>
          <Label className="text-sm font-medium text-gray-600">Payment Information</Label>
          <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Gateway:</span>
              <span className="ml-2">{transaction.payment.gateway}</span>
            </div>
            {transaction.payment.transactionId && (
              <div>
                <span className="text-gray-600">Transaction ID:</span>
                <span className="ml-2">{transaction.payment.transactionId}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
} 