import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { connectDB } from '@/lib/mongodb.js';
import mongoose from 'mongoose';
import { DeletedAccount } from '@/models/index.js';
import { authOptions } from '../../auth/[...nextauth]/route.js';

// Helper function to check authentication
async function requireAuth() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    return new NextResponse(
      JSON.stringify({ success: false, message: 'Authentication required' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }
  
  return null; // No error, continue
}

/**
 * GET /api/admin/deleted-accounts
 * Get all deleted accounts with pagination
 * Query params: page, limit, search
 */
export async function GET(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 20;
    const search = searchParams.get('search') || '';
    const skip = (page - 1) * limit;

    await connectDB();

    // Debug: Check database connection and collections
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    console.log('🔍 [admin-deleted-accounts] Available collections:', collections.map(c => c.name));

    // Try to find the correct collection name
    const possibleCollectionNames = ['deletedaccounts', 'deletedAccounts', 'DeletedAccounts', 'deleted_accounts'];
    let collectionName = null;
    
    for (const name of possibleCollectionNames) {
      const exists = collections.some(c => c.name === name);
      if (exists) {
        collectionName = name;
        console.log('🔍 [admin-deleted-accounts] Found collection:', name);
        break;
      }
    }

    // Debug: Check if model is properly initialized
    console.log('🔍 [admin-deleted-accounts] Model check:', {
      modelExists: !!DeletedAccount,
      modelName: DeletedAccount?.modelName,
      collectionName: DeletedAccount?.collection?.name || collectionName
    });

    // Build match conditions
    const matchConditions = {};

    // Add search filter
    if (search) {
      matchConditions.phoneNumber = { $regex: search, $options: 'i' };
    }

    // Debug: Log query conditions
    console.log('🔍 [admin-deleted-accounts] Query conditions:', matchConditions);

    // Get total count for pagination
    let totalCount = 0;
    let deletedAccounts = [];

    // Try using the model first
    try {
      totalCount = await DeletedAccount.countDocuments(matchConditions);
      console.log('🔍 [admin-deleted-accounts] Total count (model):', totalCount);
      
      if (totalCount > 0) {
        deletedAccounts = await DeletedAccount.find(matchConditions)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean();
      }
    } catch (modelError) {
      console.error('⚠️ [admin-deleted-accounts] Model query failed:', modelError);
    }

    // If model query returned 0, try direct database query as fallback
    if (totalCount === 0 && collectionName) {
      console.log('🔍 [admin-deleted-accounts] Trying direct database query on collection:', collectionName);
      const collection = db.collection(collectionName);
      
      // Build query for direct access
      let query = {};
      if (search) {
        query.phoneNumber = { $regex: search, $options: 'i' };
      }
      
      totalCount = await collection.countDocuments(query);
      console.log('🔍 [admin-deleted-accounts] Total count (direct):', totalCount);
      
      deletedAccounts = await collection
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray();
    }

    console.log('🔍 [admin-deleted-accounts] Fetched accounts:', deletedAccounts.length);

    // Calculate total pages
    const totalPages = Math.ceil(totalCount / limit);

    return NextResponse.json({
      success: true,
      data: deletedAccounts,
      count: deletedAccounts.length,
      pagination: {
        currentPage: page,
        totalPages,
        totalCount,
        limit,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });

  } catch (error) {
    console.error('❌ [admin-deleted-accounts] Error:', error);
    console.error('❌ [admin-deleted-accounts] Error stack:', error.stack);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch deleted accounts',
        message: error.message,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}

