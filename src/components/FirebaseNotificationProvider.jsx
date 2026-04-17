'use client';

import React, { useEffect } from 'react';
import { useFirebaseNotifications } from '@/hooks/useFirebaseNotifications.js';

export function FirebaseNotificationProvider({ children }) {
  const { isSupported, requestPermission } = useFirebaseNotifications();

  useEffect(() => {
    if (isSupported) {
      // Request permission on app load
      requestPermission();
    }
  }, [isSupported, requestPermission]);

  return <>{children}</>;
}
