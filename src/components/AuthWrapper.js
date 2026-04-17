'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function AuthWrapper({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [initializing, setInitializing] = useState(true);

  // Public routes that don't need authentication
  const publicRoutes = ['/', '/login', '/admin-setup'];
  const isPublicRoute = publicRoutes.some(route => 
    pathname === route || pathname.startsWith(route)
  );

  // Check auth immediately on mount (synchronous)
  useEffect(() => {
    const checkImmediateAuth = () => {
      try {
        const storedUser = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        
        const hasAuth = !!(storedUser && token);
        
        // If we have auth data but no user state yet, wait for it to load
        if (hasAuth && !user && loading) {
          return; // Wait for useAuth to load
        }
        
        // If no auth and trying to access protected route
        if (!hasAuth && !isPublicRoute) {
          router.replace('/login');
          return;
        }
        
        // If has auth and on login page
        if (hasAuth && pathname === '/login') {
          router.replace('/admin');
          return;
        }
        
        setInitializing(false);
      } catch (error) {
        console.error('Auth check error:', error);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        if (!isPublicRoute) {
          router.replace('/login');
        }
        setInitializing(false);
      }
    };

    checkImmediateAuth();
  }, [user, loading, pathname, router, isPublicRoute]);

  // Show loading only during very initial check
  if (loading || initializing) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return children;
} 