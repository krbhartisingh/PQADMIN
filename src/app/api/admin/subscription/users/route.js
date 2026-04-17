import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb.js';
import { Wallet, User, Transaction } from '@/models/index.js';

/**
 * GET /api/admin/subscription/users
 * Get all users with their subscription status and statistics
 * Query params: page, limit, search, status (all|active|inactive)
 */
export async function GET(request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get(10)) || 10;
    const search = searchParams.get('search') || '';
    const statusFilter = searchParams.get('status') || 'all';
    const skip = (page - 1) * limit;

    // Build match conditions
    const matchConditions = {
      'subscription.type': { $ne: 'free' }
    };

    // Add status filter
    if (statusFilter === 'active') {
      matchConditions['subscription.isActive'] = true;
    } else if (statusFilter === 'inactive') {
      matchConditions['subscription.isActive'] = false;
    }

    // Get all wallets matching conditions (for search filtering)
    let wallets = await Wallet.find(matchConditions)
      .populate('userId', 'name email phone')
      .sort({ 'subscription.endDate': -1, createdAt: -1 })
      .lean();

    // Apply search filter if provided (after population, before pagination)
    if (search) {
      wallets = wallets.filter(wallet => {
        const user = wallet.userId;
        const name = user?.name || '';
        const phone = user?.phone || '';
        const searchLower = search.toLowerCase();
        return name.toLowerCase().includes(searchLower) || 
               phone.includes(search);
      });
    }

    // Get total count after search filter
    const totalCount = wallets.length;
    const totalPages = Math.ceil(totalCount / limit);

    // Apply pagination
    wallets = wallets.slice(skip, skip + limit);

    // Calculate days remaining for each subscription
    const subscriptionsWithDetails = wallets.map(wallet => {
      let daysRemaining = null;
      
      if (wallet.subscription?.isActive && wallet.subscription?.endDate) {
        const now = new Date();
        const endDate = new Date(wallet.subscription.endDate);
        const diffTime = endDate - now;
        daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }

      return {
        _id: wallet._id,
        userId: wallet.userId._id ? wallet.userId._id.toString() : wallet.userId.toString(),
        user: wallet.userId,
        subscription: wallet.subscription,
        daysRemaining,
        coins: wallet.coins,
        quizGenerationCredits: wallet.quizGenerationCredits
      };
    });

    // Calculate statistics
    // Total subscriptions count
    const totalSubscriptions = subscriptionsWithDetails.length;
    const activeSubscriptions = subscriptionsWithDetails.filter(sub => sub.subscription?.isActive).length;

    // Get all subscription purchases and cancellations
    const allSubscriptionTransactions = await Transaction.find({
      type: { $in: ['subscription_purchase', 'subscription_cancelled'] },
      status: 'completed'
    })
      .select('userId type createdAt metadata payment')
      .sort({ createdAt: 1 })
      .lean();

    // Group by user to check which purchases were cancelled
    const userTransactions = {};
    allSubscriptionTransactions.forEach(tx => {
      const userId = tx.userId.toString();
      if (!userTransactions[userId]) {
        userTransactions[userId] = [];
      }
      userTransactions[userId].push(tx);
    });

    // Filter out cancelled purchases
    const validPurchases = [];
    Object.values(userTransactions).forEach(userTxs => {
      // Sort by date
      userTxs.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      
      // Track purchases and cancellations
      const purchases = [];
      for (const tx of userTxs) {
        if (tx.type === 'subscription_purchase') {
          purchases.push(tx);
        } else if (tx.type === 'subscription_cancelled') {
          // If there's a cancellation, mark the most recent purchase as cancelled
          if (purchases.length > 0) {
            purchases[purchases.length - 1]._cancelled = true;
          }
        }
      }
      
      // Add only non-cancelled purchases
      purchases.forEach(purchase => {
        if (!purchase._cancelled) {
          validPurchases.push(purchase);
        }
      });
    });

    // Calculate earnings from valid purchases only
    let totalEarnings = 0;
    let totalTransactions = 0;
    
    validPurchases.forEach(purchase => {
      // Only count transactions with actual payment
      const hasPayment = purchase.payment?.gateway && 
                        purchase.payment.gateway !== 'admin_manual';
      const hasPaymentAmount = purchase.metadata?.paymentDetails?.amount > 0;
      
      if (hasPayment || hasPaymentAmount) {
        let amount = 0;
        
        // Priority: paymentDetails.amount > priceINR
        if (hasPaymentAmount) {
          amount = parseFloat(purchase.metadata.paymentDetails.amount) || 0;
        } else if (purchase.metadata?.priceINR) {
          amount = parseFloat(purchase.metadata.priceINR) || 0;
        }
        
        if (amount > 0) {
          totalEarnings += amount;
          totalTransactions++;
        }
      }
    });

    // Debug logging
    console.log('💰 [subscription-stats] Earnings calculation:', {
      totalEarnings: Math.round(totalEarnings * 100) / 100,
      totalTransactions,
      validPurchases: validPurchases.length,
      totalTransactionsFound: allSubscriptionTransactions.length
    });

    // Get breakdown by plan for debugging (only valid purchases)
    const breakdownByPlan = {};
    validPurchases.forEach(purchase => {
      const planId = purchase.metadata?.planId || 'unknown';
      if (!breakdownByPlan[planId]) {
        breakdownByPlan[planId] = { count: 0, totalAmount: 0 };
      }
      
      const hasPayment = purchase.payment?.gateway && 
                        purchase.payment.gateway !== 'admin_manual';
      const hasPaymentAmount = purchase.metadata?.paymentDetails?.amount > 0;
      
      if (hasPayment || hasPaymentAmount) {
        let amount = 0;
        if (hasPaymentAmount) {
          amount = parseFloat(purchase.metadata.paymentDetails.amount) || 0;
        } else if (purchase.metadata?.priceINR) {
          amount = parseFloat(purchase.metadata.priceINR) || 0;
        }
        
        if (amount > 0) {
          breakdownByPlan[planId].count++;
          breakdownByPlan[planId].totalAmount += amount;
        }
      }
    });
    
    const breakdownResult = Object.entries(breakdownByPlan).map(([planId, data]) => ({
      _id: planId,
      count: data.count,
      totalAmount: Math.round(data.totalAmount * 100) / 100,
      avgAmount: data.count > 0 ? Math.round((data.totalAmount / data.count) * 100) / 100 : 0
    })).sort((a, b) => b.totalAmount - a.totalAmount);

    // Recalculate total subscriptions count (for all, not just current page)
    const allWalletsCount = await Wallet.countDocuments({
      'subscription.type': { $ne: 'free' }
    });
    const allActiveSubscriptions = await Wallet.countDocuments({
      'subscription.type': { $ne: 'free' },
      'subscription.isActive': true
    });

    return NextResponse.json({
      success: true,
      data: subscriptionsWithDetails,
      count: subscriptionsWithDetails.length,
      pagination: {
        currentPage: page,
        totalPages,
        totalCount: totalCount,
        limit,
        hasNext: page < totalPages,
        hasPrev: page > 1
      },
      statistics: {
        totalSubscriptions: allWalletsCount,
        activeSubscriptions: allActiveSubscriptions,
        totalEarnings: Math.round(totalEarnings * 100) / 100, // Round to 2 decimal places
        breakdown: breakdownResult || [], // Breakdown by plan for debugging
        totalValidTransactions: totalTransactions
      }
    });

  } catch (error) {
    console.error('❌ [admin-user-subscriptions] Error:', error);
    
    return NextResponse.json(
      { success: false, error: 'Failed to fetch user subscriptions' },
      { status: 500 }
    );
  }
}

