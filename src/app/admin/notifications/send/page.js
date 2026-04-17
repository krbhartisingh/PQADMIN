'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Label } from '@/components/ui/label.jsx';
import { Textarea } from '@/components/ui/textarea.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';
import { Checkbox } from '@/components/ui/checkbox.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Send, Users, Search, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import ImageUpload from '@/components/ImageUpload.jsx';

export default function AdminNotificationsPage() {
  const { data: session } = useSession();
  const user = session?.user;
  const [sending, setSending] = useState(false);
  const [users, setUsers] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [usersPage, setUsersPage] = useState(1);
  const [hasMoreUsers, setHasMoreUsers] = useState(true);
  const [usersLoadingMore, setUsersLoadingMore] = useState(false);
  const [tokenFilter, setTokenFilter] = useState('all');
  const [formData, setFormData] = useState({
    title: '',
    body: '',
    type: 'info',
    image: ''
  });

  // Fetch users for selection
  const fetchUsers = async (page = 1, search = '', append = false) => {
    try {
      if (page === 1) {
        setUsersLoading(true);
      } else {
        setUsersLoadingMore(true);
      }

      const params = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        search: search,
        hasToken: tokenFilter
      });

      const response = await makeAuthenticatedRequest(`/api/admin/users?${params}`);
      const data = await response.json();

      if (data.success) {
        const newUsers = data.data.users;
        const pagination = data.data.pagination;


        if (append) {
          setUsers(prev => [...prev, ...newUsers]);
        } else {
          setUsers(newUsers);
        }

        setHasMoreUsers(pagination.hasNext);
        setUsersPage(page);
      } else {
        toast.error('Failed to fetch users');
      }
    } catch (error) {
      toast.error('Error fetching users');
      console.error('Error:', error);
    } finally {
      setUsersLoading(false);
      setUsersLoadingMore(false);
    }
  };

  // Load more users (infinite scroll)
  const loadMoreUsers = async () => {
    if (!hasMoreUsers || usersLoadingMore) {
      return;
    }
    
    const nextPage = usersPage + 1;
    await fetchUsers(nextPage, userSearch, true);
  };

  // Load users on component mount
  useEffect(() => {
    fetchUsers(1, '', false);
  }, []);

  // Search users with debounce (real-time search)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      // Reset pagination when searching
      setUsersPage(1);
      setHasMoreUsers(true);
      fetchUsers(1, userSearch, false);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [userSearch, tokenFilter]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleUserSelect = (userId, checked) => {
    if (checked) {
      setSelectedUsers(prev => [...prev, userId]);
    } else {
      setSelectedUsers(prev => prev.filter(id => id !== userId));
    }
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      const allUserIds = users.map(user => user._id);
      setSelectedUsers(allUserIds);
    } else {
      setSelectedUsers([]);
    }
  };

  // Handle scroll for infinite loading
  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    const isNearBottom = scrollTop + clientHeight >= scrollHeight - 100;

    if (isNearBottom && hasMoreUsers && !usersLoadingMore) {
      loadMoreUsers();
    }
  };

  // Helper function to make authenticated API requests (consistent with other admin pages)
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

  const handleSend = async () => {
    if (selectedUsers.length === 0) {
      toast.error('Please select at least one user');
      return;
    }

    if (!formData.title || !formData.body) {
      toast.error('Please fill in title and message');
      return;
    }

    setSending(true);
    try {
      const response = await makeAuthenticatedRequest('/api/admin/notifications/send', {
        method: 'POST',
            body: JSON.stringify({
              userIds: selectedUsers,
              title: formData.title,
              body: formData.body,
              type: formData.type,
              image: formData.image
            })
      });

      const data = await response.json();
      
          if (data.success) {
            toast.success(`Notification sent to ${data.successful} users`);
            setFormData({ title: '', body: '', type: 'info', image: '' });
            setSelectedUsers([]);
          } else {
            toast.error(data.message || 'Failed to send notification');
          }
    } catch (error) {
      toast.error('Failed to send notification');
      console.error('Error:', error);
    } finally {
      setSending(false);
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
          <p className="text-muted-foreground">Admin access required</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8">Send Notifications</h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - User Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Select Users
            </CardTitle>
            <CardDescription>
              Choose users to send notifications to
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Users</Label>
              <Badge variant="secondary">
                {selectedUsers.length} selected
              </Badge>
            </div>
            
                {/* Search Users */}
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search users by name or phone..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="pl-10"
                  />
                </div>

                {/* FCM Token Filter */}
                <div className="space-y-2">
                  <Label htmlFor="token-filter">FCM Token Filter</Label>
                  <Select
                    value={tokenFilter}
                    onValueChange={setTokenFilter}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Users</SelectItem>
                      <SelectItem value="yes">With FCM Token</SelectItem>
                      <SelectItem value="no">Without FCM Token</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

            {/* Select All */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="select-all"
                checked={selectedUsers.length === users.length && users.length > 0}
                onCheckedChange={handleSelectAll}
              />
              <Label htmlFor="select-all" className="text-sm">
                Select All ({users.length} users)
              </Label>
            </div>

            {/* Users List */}
            <div 
              className="max-h-96 overflow-y-auto border rounded-lg p-2 space-y-2"
              onScroll={handleScroll}
            >
              {usersLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  <span className="text-sm text-muted-foreground">Loading users...</span>
                </div>
              ) : users.length === 0 ? (
                <div className="text-center py-8 text-sm text-muted-foreground">
                  {userSearch ? 'No users found for your search' : 'No users found'}
                </div>
              ) : (
                <>
                  {users.map((userItem) => (
                    <div key={userItem._id} className="flex items-center space-x-2 p-2 hover:bg-muted/50 rounded">
                      <Checkbox
                        id={userItem._id}
                        checked={selectedUsers.includes(userItem._id)}
                        onCheckedChange={(checked) => handleUserSelect(userItem._id, checked)}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium truncate">{userItem.name}</span>
                          {userItem.hasFcmToken && (
                            <Badge variant="outline" className="text-xs">
                              FCM
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-muted-foreground truncate">{userItem.phone}</p>
                          {userItem.deviceCount > 0 && (
                            <span className="text-xs text-muted-foreground">
                              {userItem.deviceCount} device{userItem.deviceCount !== 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {/* Load More Indicator */}
                  {usersLoadingMore && (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      <span className="text-sm text-muted-foreground">Loading more users...</span>
                    </div>
                  )}
                  
                  {/* End of List Indicator */}
                  {!hasMoreUsers && users.length > 0 && (
                    <div className="text-center py-2 text-xs text-muted-foreground">
                      No more users to load
                    </div>
                  )}
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Right Column - Notification Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Send className="h-5 w-5" />
              Notification Details
            </CardTitle>
            <CardDescription>
              Compose your notification message
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                placeholder="Notification title"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="body">Message</Label>
              <Textarea
                id="body"
                value={formData.body}
                onChange={(e) => handleInputChange('body', e.target.value)}
                placeholder="Notification message"
                rows={6}
              />
            </div>

                <div className="space-y-2">
                  <Label htmlFor="type">Type</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) => handleInputChange('type', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="info">Info</SelectItem>
                      <SelectItem value="success">Success</SelectItem>
                      <SelectItem value="warning">Warning</SelectItem>
                      <SelectItem value="error">Error</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="image">Notification Image (Optional)</Label>
                  <ImageUpload
                    value={formData.image}
                    onChange={(url) => handleInputChange('image', url)}
                    placeholder="Upload notification image"
                    maxSize={2 * 1024 * 1024} // 2MB
                    title="notification"
                    className="w-full"
                  />
                </div>

            <Button 
              onClick={handleSend} 
              disabled={sending || selectedUsers.length === 0}
              className="w-full"
              size="lg"
            >
              {sending ? (
                <>
                  <Send className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send to {selectedUsers.length} User{selectedUsers.length !== 1 ? 's' : ''}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
