'use client';

import { useState, useEffect } from 'react'; 

// Client-side authentication utilities
export class AuthManager {
  static getToken() {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token');
  }

  static getUser() {
    if (typeof window === 'undefined') return null;
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  }

  static isAuthenticated() {
    return !!this.getToken();
  }

  static isAdmin() {
    const user = this.getUser();
    return user?.role === 'admin';
  }

  static isUser() {
    const user = this.getUser();
    return user?.role === 'user';
  }

  static setAuth(user, token) {
    if (typeof window === 'undefined') return;
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('token', token);
  }

  static clearAuth() {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  }

  static logout() {
    this.clearAuth();
    window.location.href = '/login';
  }

  static redirectBasedOnRole(user) {
    if (typeof window === 'undefined') return;
    
    if (user.role === 'admin') {
      window.location.href = '/admin';
    } else {
      window.location.href = '/dashboard';
    }
  }

  static checkAuthAndRedirect() {
    if (typeof window === 'undefined') return;
    
    const user = this.getUser();
    const currentPath = window.location.pathname;
    
    if (!user) {
      if (!['/login', '/register', '/'].includes(currentPath)) {
        window.location.href = '/login';
      }
      return;
    }

    // Redirect based on role if on wrong page
    if (user.role === 'admin' && currentPath.startsWith('/dashboard')) {
      window.location.href = '/admin';
    } else if (user.role === 'user' && currentPath.startsWith('/admin')) {
      window.location.href = '/dashboard';
    }
  }

  // API request helper with authentication
  static async makeAuthenticatedRequest(url, options = {}) {
    const token = this.getToken();
    
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers
      }
    };

    const requestOptions = {
      ...defaultOptions,
      ...options,
      headers: {
        ...defaultOptions.headers,
        ...options.headers
      }
    };

    try {
      const response = await fetch(url, requestOptions);
      
      // Handle unauthorized responses
      if (response.status === 401) {
        this.logout();
        throw new Error('Unauthorized');
      }

      return response;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }
}

// React hook for authentication
export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check authentication on component mount
    const checkAuth = () => {
      const storedUser = AuthManager.getUser();
      setUser(storedUser);
      setLoading(false);
    };

    checkAuth();

    // Listen for storage changes (logout from another tab)
    const handleStorageChange = (e) => {
      if (e.key === 'user' || e.key === 'token') {
        checkAuth();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const login = (userData, token) => {
    AuthManager.setAuth(userData, token);
    setUser(userData);
  };

  const logout = () => {
    AuthManager.clearAuth();
    setUser(null);
    window.location.href = '/login';
  };

  return {
    user,
    loading,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isUser: user?.role === 'user',
    login,
    logout
  };
}

// HOC for protecting routes
export function withAuth(Component, requiredRole = null) {
  return function AuthenticatedComponent(props) {
    const { user, loading } = useAuth();

    useEffect(() => {
      if (!loading) {
        if (!user) {
          window.location.href = '/login';
          return;
        }

        if (requiredRole && user.role !== requiredRole) {
          AuthManager.redirectBasedOnRole(user);
          return;
        }
      }
    }, [user, loading]);

    if (loading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
      );
    }

    if (!user || (requiredRole && user.role !== requiredRole)) {
      return null;
    }

    return <Component {...props} />;
  };
}

// Component for role-based rendering
export function RoleGuard({ children, allowedRoles, fallback = null }) {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.role)) {
    return fallback;
  }

  return children;
} 