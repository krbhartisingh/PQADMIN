import { User, Otp } from '../models/index.js';
import { connectDB } from './mongodb.js';

export class CleanupService {
  // Configuration for batch processing
  static BATCH_SIZE = 1000; // Process 1000 records at a time
  static MAX_BATCHES = 50; // Maximum batches per cleanup run
  static DELAY_BETWEEN_BATCHES = 100; // 100ms delay between batches

  // Clean up expired temp users with batch processing
  static async cleanupExpiredTempUsers() {
    try {
      await connectDB();
      
      let totalDeleted = 0;
      let batchCount = 0;
      const startTime = Date.now();
      
      while (batchCount < this.MAX_BATCHES) {
        // Find expired temp users in batches
        const expiredUsers = await User.find({
          accountStatus: 'temp',
          tempUserExpiresAt: { $lt: new Date() }
        })
        .limit(this.BATCH_SIZE)
        .select('_id') // Only select IDs for efficiency
        .lean(); // Use lean() for better performance
        
        if (expiredUsers.length === 0) {
          break;
        }
        
        // Extract IDs for batch deletion
        const userIds = expiredUsers.map(user => user._id);
        
        // Delete users and their related data in batches
        const deleteResult = await this.deleteUsersWithRelatedData(userIds);
        totalDeleted += deleteResult.deletedCount;
        batchCount++;
        
        // Add delay between batches to prevent overwhelming the database
        if (expiredUsers.length === this.BATCH_SIZE && batchCount < this.MAX_BATCHES) {
          await this.delay(this.DELAY_BETWEEN_BATCHES);
        }
      }
      
      const duration = Date.now() - startTime;
      
      return { deletedCount: totalDeleted, batches: batchCount, duration };
    } catch (error) {
      console.error('Error cleaning up temp users:', error);
      throw error;
    }
  }

  // Delete users and their related data efficiently
  static async deleteUsersWithRelatedData(userIds) {
    try {
      const { Wallet, QuizAttempt, Transaction } = await import('../models/index.js');
      
      // Delete related data in parallel
      const [walletResult, quizAttemptResult, transactionResult] = await Promise.all([
        Wallet.deleteMany({ userId: { $in: userIds } }),
        QuizAttempt.deleteMany({ userId: { $in: userIds } }),
        Transaction.deleteMany({ userId: { $in: userIds } })
      ]);
      
      // Finally delete the users
      const userResult = await User.deleteMany({ _id: { $in: userIds } });
      
      return {
        deletedCount: userResult.deletedCount,
        relatedData: {
          wallets: walletResult.deletedCount,
          quizAttempts: quizAttemptResult.deletedCount,
          transactions: transactionResult.deletedCount
        }
      };
    } catch (error) {
      console.error('Error deleting users with related data:', error);
      throw error;
    }
  }

  // Clean up expired and used OTPs with batch processing
  static async cleanupExpiredOTPs() {
    try {
      await connectDB();
      
      let totalDeleted = 0;
      let batchCount = 0;
      const startTime = Date.now();
      
      while (batchCount < this.MAX_BATCHES) {
        // Find expired OTPs in batches
        const expiredOtps = await Otp.find({
          $or: [
            // OTPs that have exceeded their validFor duration
            {
              $expr: {
                $gt: [
                  new Date(),
                  { $add: ["$createdAt", "$validFor"] }
                ]
              }
            },
            // Used OTPs older than 24 hours
            { 
              isUsed: true, 
              createdAt: { $lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } 
            }
          ]
        })
        .limit(this.BATCH_SIZE)
        .select('_id')
        .lean();
        
        if (expiredOtps.length === 0) {
          break;
        }
        
        const otpIds = expiredOtps.map(otp => otp._id);
        const result = await Otp.deleteMany({ _id: { $in: otpIds } });
        
        totalDeleted += result.deletedCount;
        batchCount++;
        
        if (expiredOtps.length === this.BATCH_SIZE && batchCount < this.MAX_BATCHES) {
          await this.delay(this.DELAY_BETWEEN_BATCHES);
        }
      }
      
      const duration = Date.now() - startTime;
      
      return { deletedCount: totalDeleted, batches: batchCount, duration };
    } catch (error) {
      console.error('Error cleaning up OTPs:', error);
      throw error;
    }
  }

  // Clean up all used OTPs immediately with batch processing
  static async cleanupUsedOTPs() {
    try {
      await connectDB();
      
      let totalDeleted = 0;
      let batchCount = 0;
      const startTime = Date.now();
      
      while (batchCount < this.MAX_BATCHES) {
        const usedOtps = await Otp.find({ isUsed: true })
          .limit(this.BATCH_SIZE)
          .select('_id')
          .lean();
        
        if (usedOtps.length === 0) {
          break;
        }
        
        const otpIds = usedOtps.map(otp => otp._id);
        const result = await Otp.deleteMany({ _id: { $in: otpIds } });
        
        totalDeleted += result.deletedCount;
        batchCount++;
        
        if (usedOtps.length === this.BATCH_SIZE && batchCount < this.MAX_BATCHES) {
          await this.delay(this.DELAY_BETWEEN_BATCHES);
        }
      }
      
      const duration = Date.now() - startTime;
      
      return { deletedCount: totalDeleted, batches: batchCount, duration };
    } catch (error) {
      console.error('Error cleaning up used OTPs:', error);
      throw error;
    }
  }

  // Utility function to add delays
  static delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Run all cleanup tasks with performance monitoring
  static async runCleanup(options = {}) {
    const startTime = Date.now();
    const { 
      skipUsers = false, 
      skipOtps = false, 
      maxBatches = this.MAX_BATCHES,
      batchSize = this.BATCH_SIZE 
    } = options;
    
    try {
      // Temporarily override configuration if provided
      const originalBatchSize = this.BATCH_SIZE;
      const originalMaxBatches = this.MAX_BATCHES;
      
      if (batchSize !== this.BATCH_SIZE) this.BATCH_SIZE = batchSize;
      if (maxBatches !== this.MAX_BATCHES) this.MAX_BATCHES = maxBatches;
      
      const cleanupTasks = [];
      
      if (!skipUsers) {
        cleanupTasks.push(this.cleanupExpiredTempUsers());
      }
      
      if (!skipOtps) {
        cleanupTasks.push(this.cleanupExpiredOTPs());
        cleanupTasks.push(this.cleanupUsedOTPs());
      }
      
      const results = await Promise.all(cleanupTasks);
      
      // Restore original configuration
      this.BATCH_SIZE = originalBatchSize;
      this.MAX_BATCHES = originalMaxBatches;
      
      const totalDuration = Date.now() - startTime;
      const [tempUsersResult, expiredOtpsResult, usedOtpsResult] = results;
      
      const summary = {
        tempUsersDeleted: tempUsersResult?.deletedCount || 0,
        expiredOtpsDeleted: expiredOtpsResult?.deletedCount || 0,
        usedOtpsDeleted: usedOtpsResult?.deletedCount || 0,
        totalOtpsDeleted: (expiredOtpsResult?.deletedCount || 0) + (usedOtpsResult?.deletedCount || 0),
        totalBatches: (tempUsersResult?.batches || 0) + (expiredOtpsResult?.batches || 0) + (usedOtpsResult?.batches || 0),
        totalDuration,
        performance: {
          usersPerSecond: tempUsersResult?.deletedCount ? Math.round(tempUsersResult.deletedCount / (tempUsersResult.duration / 1000)) : 0,
          otpsPerSecond: (expiredOtpsResult?.deletedCount || 0) + (usedOtpsResult?.deletedCount || 0) ? 
            Math.round(((expiredOtpsResult?.deletedCount || 0) + (usedOtpsResult?.deletedCount || 0)) / (totalDuration / 1000)) : 0
        },
        timestamp: new Date()
      };
      
      return summary;
    } catch (error) {
      console.error('Cleanup process failed:', error);
      throw error;
    }
  }

  // Schedule cleanup to run periodically with smart scheduling
  static scheduleCleanup(options = {}) {
    const {
      interval = 60 * 60 * 1000, // 1 hour default
      runImmediately = true,
      adaptiveInterval = true, // Adjust interval based on data volume
      maxInterval = 24 * 60 * 60 * 1000, // Max 24 hours
      minInterval = 15 * 60 * 1000 // Min 15 minutes
    } = options;
    
    let currentInterval = interval;
    let lastCleanupStats = null;
    
    const runCleanupWithStats = async () => {
      try {
        const stats = await this.runCleanup();
        lastCleanupStats = stats;
        
        // Adaptive interval: if we deleted a lot of data, run more frequently
        if (adaptiveInterval && stats) {
          const totalDeleted = stats.tempUsersDeleted + stats.totalOtpsDeleted;
          
          if (totalDeleted > 1000) {
            // High volume - run more frequently
            currentInterval = Math.max(minInterval, currentInterval * 0.5);
          } else if (totalDeleted < 100) {
            // Low volume - run less frequently
            currentInterval = Math.min(maxInterval, currentInterval * 1.5);
          }
          
        }
        
        return stats;
      } catch (error) {
        console.error('Scheduled cleanup failed:', error);
        return null;
      }
    };
    
    // Run cleanup immediately if requested
    if (runImmediately) {
      runCleanupWithStats().catch(console.error);
    }
    
    // Schedule periodic cleanup
    const scheduleNext = () => {
      setTimeout(async () => {
        await runCleanupWithStats();
        scheduleNext(); // Schedule the next run
      }, currentInterval);
    };
    
    scheduleNext();
    
    // Return stats getter for monitoring
    return {
      getLastStats: () => lastCleanupStats,
      getCurrentInterval: () => currentInterval,
      forceRun: () => runCleanupWithStats()
    };
  }

  // Get cleanup statistics and performance metrics
  static async getCleanupStats() {
    try {
      await connectDB();
      
      const [tempUserCount, expiredOtpCount, usedOtpCount, totalUserCount, totalOtpCount] = await Promise.all([
        User.countDocuments({ 
          accountStatus: 'temp', 
          tempUserExpiresAt: { $lt: new Date() } 
        }),
        Otp.countDocuments({
          $expr: {
            $gt: [
              new Date(),
              { $add: ["$createdAt", "$validFor"] }
            ]
          }
        }),
        Otp.countDocuments({ isUsed: true }),
        User.countDocuments(),
        Otp.countDocuments()
      ]);
      
      return {
        pendingCleanup: {
          tempUsers: tempUserCount,
          expiredOtps: expiredOtpCount,
          usedOtps: usedOtpCount,
          total: tempUserCount + expiredOtpCount + usedOtpCount
        },
        totalRecords: {
          users: totalUserCount,
          otps: totalOtpCount
        },
        cleanupRatio: {
          users: totalUserCount > 0 ? (tempUserCount / totalUserCount * 100).toFixed(2) : 0,
          otps: totalOtpCount > 0 ? ((expiredOtpCount + usedOtpCount) / totalOtpCount * 100).toFixed(2) : 0
        },
        timestamp: new Date()
      };
    } catch (error) {
      console.error('Error getting cleanup stats:', error);
      throw error;
    }
  }
} 