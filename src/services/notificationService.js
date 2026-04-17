import { messaging } from '@/lib/firebase.js';
import Notification from '@/models/Notification.js';
import UserDevice from '@/models/UserDevice.js';
import { connectDB } from '@/lib/mongodb.js';

class NotificationService {
  // Send notification to a single user
  static async sendNotification(userId, { title, body, type = 'info', image = '', data = {} }) {
    try {
      await connectDB();

      // Get user's FCM token
      const device = await UserDevice.findOne({ userId, isActive: true });
      if (!device) {
        return { success: false, message: 'No active device found' };
      }

      // Create notification record
      const notification = new Notification({
        title,
        body,
        userId,
        type,
        image,
        data
      });
      await notification.save();

      // Send push notification
      const message = {
        token: device.fcmToken,
        notification: { 
          title, 
          body,
          // iOS image support
          ...(image && { imageUrl: image })
        },
        // Android-specific configuration
        android: {
          ...(image && {
            notification: {
              imageUrl: image
            }
          })
        },
        // iOS-specific configuration (APNS)
        apns: {
          ...(image && {
            payload: {
              aps: {
                alert: {
                  title,
                  body,
                  imageUrl: image
                }
              }
            }
          })
        },
        data: {
          notificationId: notification._id.toString(),
          type,
          ...(image && { imageUrl: image, image: image }), // Support both keys for compatibility
          ...data
        }
      };

      const response = await messaging.send(message);

      return {
        success: true,
        messageId: response,
        notificationId: notification._id
      };

    } catch (error) {
      console.error('Send notification error:', error);
      return { success: false, message: error.message };
    }
  }

  // Send notification to multiple users
  static async sendBulkNotification(userIds, { title, body, type = 'info', image = '', data = {} }, sentBy) {
    try {
      await connectDB();

      // Create single notification record with all recipients
      const recipients = userIds.map(userId => ({
        userId,
        delivered: false,
        read: false
      }));

      const notification = new Notification({
        title,
        body,
        recipients,
        type,
        image,
        data,
        sentBy
      });
      await notification.save();

      // Send push notifications to each user
      const results = [];
      for (const recipient of recipients) {
        let device = null;
        try {
          // Get user's FCM token - get most recent active device
          device = await UserDevice.findOne({ 
            userId: recipient.userId, 
            isActive: true 
          }).sort({ updatedAt: -1 }); // Get most recently updated device

          if (!device) {
            results.push({ 
              userId: recipient.userId, 
              success: false, 
              message: 'No active device found' 
            });
            continue;
          }

          // Send push notification
          const message = {
            token: device.fcmToken,
            notification: { 
              title, 
              body,
              // iOS image support
              ...(image && { imageUrl: image })
            },
            // Android-specific configuration
            android: {
              ...(image && {
                notification: {
                  imageUrl: image
                }
              })
            },
            // iOS-specific configuration (APNS)
            apns: {
              ...(image && {
                payload: {
                  aps: {
                    alert: {
                      title,
                      body,
                      imageUrl: image
                    }
                  }
                }
              })
            },
            data: {
              notificationId: notification._id.toString(),
              type,
              ...(image && { imageUrl: image, image: image }), // Support both keys for compatibility
              ...data
            }
          };

          const response = await messaging.send(message);

          // Update recipient as delivered
          await Notification.updateOne(
            { _id: notification._id, 'recipients.userId': recipient.userId },
            { 
              $set: { 
                'recipients.$.delivered': true,
                'recipients.$.fcmMessageId': response
              }
            }
          );

          results.push({ 
            userId: recipient.userId, 
            success: true, 
            messageId: response 
          });

        } catch (error) {
          console.error(`Failed to send to user ${recipient.userId}:`, error);
          
          // Check if error is due to invalid/expired FCM token
          const errorCode = error.code || error.errorInfo?.code || '';
          const isInvalidToken = 
            errorCode === 'messaging/invalid-registration-token' ||
            errorCode === 'messaging/registration-token-not-registered' ||
            errorCode === 'messaging/invalid-argument' ||
            error.message?.includes('Requested entity was not found') ||
            error.message?.includes('not found');
          
          // If token is invalid, mark device as inactive
          if (isInvalidToken && device) {
            try {
              await UserDevice.updateOne(
                { _id: device._id },
                { $set: { isActive: false } }
              );
              console.log(`Marked device ${device._id} as inactive due to invalid FCM token for user ${recipient.userId}`);
            } catch (updateError) {
              console.error(`Failed to mark device as inactive:`, updateError);
            }
          }
          
          results.push({ 
            userId: recipient.userId, 
            success: false, 
            message: isInvalidToken 
              ? 'Invalid or expired device token (device marked as inactive)' 
              : error.message,
            errorCode: errorCode || 'unknown'
          });
        }
      }

      return {
        success: true,
        notificationId: notification._id,
        results,
        total: userIds.length,
        successful: results.filter(r => r.success).length
      };

    } catch (error) {
      console.error('Bulk notification error:', error);
      return { success: false, message: error.message };
    }
  }

  // Get user notifications
  static async getUserNotifications(userId, { limit = 20, page = 1 } = {}) {
    try {
      await connectDB();

      const skip = (page - 1) * limit;
      const notifications = await Notification.find({ 
        'recipients.userId': userId 
      })
        .populate('sentBy', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      // Transform notifications to include user-specific read status
      const transformedNotifications = notifications.map(notification => {
        const userRecipient = notification.recipients.find(
          r => r.userId.toString() === userId.toString()
        );
        
        return {
          _id: notification._id,
          title: notification.title,
          body: notification.body,
          type: notification.type,
          image: notification.image,
          data: notification.data,
          sentBy: notification.sentBy,
          sentAt: notification.sentAt,
          createdAt: notification.createdAt,
          isRead: userRecipient?.read || false,
          readAt: userRecipient?.readAt,
          delivered: userRecipient?.delivered || false
        };
      });

      const total = await Notification.countDocuments({ 
        'recipients.userId': userId 
      });
      
      const unreadCount = await Notification.countDocuments({ 
        'recipients.userId': userId,
        'recipients.read': false
      });

      return {
        success: true,
        notifications: transformedNotifications,
        total,
        unreadCount,
        hasMore: skip + limit < total
      };

    } catch (error) {
      console.error('Get notifications error:', error);
      return { success: false, message: error.message };
    }
  }

  // Mark notification as read
  static async markAsRead(notificationId, userId) {
    try {
      await connectDB();

      const notification = await Notification.findOneAndUpdate(
        { 
          _id: notificationId, 
          'recipients.userId': userId 
        },
        { 
          $set: { 
            'recipients.$.read': true,
            'recipients.$.readAt': new Date()
          }
        },
        { new: true }
      );

      if (!notification) {
        return { success: false, message: 'Notification not found' };
      }

      return { success: true, notification };

    } catch (error) {
      console.error('Mark as read error:', error);
      return { success: false, message: error.message };
    }
  }

  // Mark all notifications as read
  static async markAllAsRead(userId) {
    try {
      await connectDB();

      const result = await Notification.updateMany(
        { 
          'recipients.userId': userId,
          'recipients.read': false
        },
        { 
          $set: { 
            'recipients.$.read': true,
            'recipients.$.readAt': new Date()
          }
        }
      );

      return {
        success: true,
        modifiedCount: result.modifiedCount
      };

    } catch (error) {
      console.error('Mark all as read error:', error);
      return { success: false, message: error.message };
    }
  }
}

export default NotificationService;
