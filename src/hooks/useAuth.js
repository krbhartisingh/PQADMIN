'use client';

import { useState, useEffect, useContext, createContext } from 'react';
import { useRouter } from 'next/navigation';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  // Initialize state from localStorage synchronously
  const getInitialState = () => {
    if (typeof window === 'undefined') return { user: null, loading: true };
    
    try {
      const storedUser = localStorage.getItem('user');
      const token = localStorage.getItem('token');
      
      if (storedUser && token) {
        const userData = JSON.parse(storedUser);
        return { user: userData, loading: false };
      }
    } catch (error) {
      console.error('Initial auth state error:', error);
      localStorage.removeItem('user');
      localStorage.removeItem('token');
    }
    
    return { user: null, loading: false };
  };

  const initialState = getInitialState();
  const [user, setUser] = useState(initialState.user);
  const [loading, setLoading] = useState(initialState.loading);
  const router = useRouter();

  // Verify token with server in background after initial load
  useEffect(() => {
    if (user) {
      const token = localStorage.getItem('token');
      if (token) {
        verifyTokenWithServer(token);
      }
    }
  }, []); // Only run once

  // Send OTP
  const sendOTP = async (phone, type = 'login', userData = null) => {
    try {
      const response = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ phone, type, userData }),
      });

      const data = await response.json();
      return data;
    } catch (error) {
      throw new Error(error.message || 'Failed to send OTP');
    }
  };

  // Resend OTP with better error handling
  const resendOTP = async (phone, type = 'login', userData = null) => {
    try {
      const response = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ phone, type, userData }),
      });

      const data = await response.json();
      
      if (response.status === 429) {
        // Too many requests - return wait time info
        return {
          ...data,
          isRateLimit: true
        };
      }
      
      return data;
    } catch (error) {
      throw new Error(error.message || 'Failed to resend OTP');
    }
  };

  // Register user
  const register = async (userData) => {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      const data = await response.json();
      
      if (data.success) {
        // Store auth data
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('token', data.token);
        setUser(data.user);
        
        // All users go to admin dashboard
        router.replace('/admin');
      }
      
      return data;
    } catch (error) {
      throw new Error(error.message || 'Registration failed');
    }
  };

  // Login user
  const login = async (loginData) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(loginData),
      });

      const data = await response.json();
      
      if (data.success) {
        // Store auth data
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('token', data.token);
        setUser(data.user);
        
        // All users go to admin dashboard
        router.replace('/admin');
      }
      
      return data;
    } catch (error) {
      throw new Error(error.message || 'Login failed');
    }
  };

  // Logout user
  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
      });
    } catch (error) {
      console.error('Logout API error:', error);
    } finally {
      // Always clear local state regardless of API response
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      setUser(null);
      router.replace('/login');
    }
  };



  // Verify token with server in background
  const verifyTokenWithServer = async (token) => {
    try {
      const response = await fetch('/api/auth/profile', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        // Token is invalid, clear auth
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        setUser(null);
      }
    } catch (error) {
      console.error('Token verification error:', error);
      // Don't clear auth on network errors, only on 401/403
    }
  };

  // Helper function to make authenticated API requests
  const makeAuthenticatedRequest = async (url, options = {}) => {
    const token = localStorage.getItem('token');
    
    const defaultHeaders = {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    };

    const requestOptions = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers
      }
    };

    try {
      const response = await fetch(url, requestOptions);
      
      // Handle unauthorized responses
      if (response.status === 401) {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        setUser(null);
        router.replace('/login');
        throw new Error('Unauthorized');
      }

      return response;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  };

  const value = {
    user,
    loading,
    sendOTP,
    resendOTP,
    register,
    login,
    logout,
    makeAuthenticatedRequest,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isUser: user?.role === 'user'
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}; 