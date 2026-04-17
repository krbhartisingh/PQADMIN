'use client';

import { useState, useEffect } from 'react';
import { messaging, getToken, onMessage } from '@/lib/firebase-client.js';
import { useSession } from 'next-auth/react';

export function useFirebaseNotifications() {
  const { data: session } = useSession();
  const user = session?.user;
  const [fcmToken, setFcmToken] = useState(null);
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState(null);

  // Request notification permission and get FCM token
  const requestPermission = async () => {
    if (!messaging) {
      console.warn('Firebase Messaging not initialized');
      return null;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        const token = await getToken(messaging, {
          vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || '',
        });
        
        if (token) {
          setFcmToken(token);
          setError(null);
          return token;
        }
      } else {
        console.log('Notification permission denied by user');
      }
    } catch (error) {
      console.warn('FCM Error (notifications disabled):', error.message);
      setError(error.message);
      // Don't throw - notifications are optional feature
    }
    return null;
  };

  // Register device with backend
  const registerDevice = async (token) => {
    if (!user || !token) return;

    try {
      const response = await fetch('/api/user/device/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fcmToken: token,
          deviceType: 'web'
        })
      });

      if (response.ok) {
        console.log('Device registered successfully');
      }
    } catch (error) {
      console.error('Error registering device:', error);
    }
  };

  // Handle foreground messages
  useEffect(() => {
    if (!messaging) return;

    const unsubscribe = onMessage(messaging, (payload) => {
      console.log('Message received in foreground:', payload);
      
      // Show notification in foreground
      if (payload.notification) {
        new Notification(payload.notification.title, {
          body: payload.notification.body,
          icon: '/favicon.ico',
          badge: '/favicon.ico'
        });
      }
    });

    return () => unsubscribe();
  }, []);

  // Initialize notifications (opt-in feature)
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator && 'Notification' in window) {
      setIsSupported(true);
      
      // Only auto-initialize if user has explicitly enabled notifications
      // This prevents errors on initial load
      if (user && localStorage.getItem('notifications_enabled') === 'true') {
        requestPermission().then(token => {
          if (token) {
            registerDevice(token);
          }
        }).catch(err => {
          console.warn('Notification initialization failed:', err);
        });
      }
    }
  }, [user]);

  return {
    fcmToken,
    isSupported,
    error,
    requestPermission,
    registerDevice
  };
}
