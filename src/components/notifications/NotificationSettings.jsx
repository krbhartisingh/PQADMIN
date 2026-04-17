'use client';

import { useState } from 'react';
import { Bell, BellOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useFirebaseNotifications } from '@/hooks/useFirebaseNotifications';

/**
 * NotificationSettings Component
 * 
 * Allows users to manually enable/disable push notifications
 * with proper error handling and feedback
 */
export default function NotificationSettings() {
  const { fcmToken, isSupported, error, requestPermission } = useFirebaseNotifications();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [enabled, setEnabled] = useState(
    typeof window !== 'undefined' ? localStorage.getItem('notifications_enabled') === 'true' : false
  );

  const handleEnableNotifications = async () => {
    setLoading(true);
    setStatus(null);

    try {
      const token = await requestPermission();
      
      if (token) {
        localStorage.setItem('notifications_enabled', 'true');
        setEnabled(true);
        setStatus({ type: 'success', message: 'Notifications enabled successfully!' });
      } else {
        setStatus({ 
          type: 'error', 
          message: 'Could not enable notifications. Please check your browser settings.' 
        });
      }
    } catch (err) {
      setStatus({ 
        type: 'error', 
        message: 'Failed to enable notifications. Firebase Cloud Messaging may not be configured.' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDisableNotifications = () => {
    localStorage.setItem('notifications_enabled', 'false');
    setEnabled(false);
    setStatus({ type: 'success', message: 'Notifications disabled.' });
  };

  if (!isSupported) {
    return (
      <Alert variant="warning">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Push notifications are not supported in your browser.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            {enabled ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
            Push Notifications
          </h3>
          <p className="text-sm text-muted-foreground">
            {enabled 
              ? 'Receive real-time updates and alerts' 
              : 'Get notified about important events'}
          </p>
        </div>

        <Button
          onClick={enabled ? handleDisableNotifications : handleEnableNotifications}
          disabled={loading}
          variant={enabled ? 'outline' : 'default'}
        >
          {loading ? 'Processing...' : enabled ? 'Disable' : 'Enable'}
        </Button>
      </div>

      {/* Status Messages */}
      {status && (
        <Alert variant={status.type === 'success' ? 'default' : 'destructive'}>
          {status.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <AlertDescription>{status.message}</AlertDescription>
        </Alert>
      )}

      {/* Error from FCM */}
      {error && !status && (
        <Alert variant="warning">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Configuration Issue:</strong> {error}
            <br />
            <span className="text-xs mt-1 block">
              Contact your administrator to enable Firebase Cloud Messaging.
            </span>
          </AlertDescription>
        </Alert>
      )}

      {/* Debug Info (only in development) */}
      {process.env.NODE_ENV === 'development' && fcmToken && (
        <Alert>
          <AlertDescription>
            <strong>FCM Token:</strong>
            <code className="block mt-1 text-xs break-all bg-muted p-2 rounded">
              {fcmToken.substring(0, 50)}...
            </code>
          </AlertDescription>
        </Alert>
      )}

      {/* Help Text */}
      <div className="text-xs text-muted-foreground space-y-1">
        <p>• Notifications require browser permission</p>
        <p>• Make sure your browser allows notifications for this site</p>
        <p>• You can change this setting anytime</p>
      </div>
    </div>
  );
}

