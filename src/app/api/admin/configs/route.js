import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/route.js';
import { connectDB } from '../../../../lib/mongodb';
import {
  getConfigByCategory,
  updateConfigByCategory,
  getAllConfigs
} from '../../../../lib/configService';

const VALID_CATEGORIES = [
  'ai_apis',
  'vision',
  'firebase_client',
  'firebase_admin',
  'payment_razorpay',
  'payment_cashfree',
  'whatsapp',
  'phone_gateway',
  'ads',
  'app_settings'
];

// Helper function to check authentication
async function requireAuth() {
  const session = await getServerSession(authOptions);
  
  if (!session || !session.user) {
    return new NextResponse(
      JSON.stringify({ success: false, message: 'Authentication required' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }
  
  // Debug logging to see what's in the session
  console.log('Configs API - Session user:', {
    id: session.user.id,
    role: session.user.role,
    phone: session.user.phone
  });
  
  if (session.user.role !== 'admin') {
    console.log('Configs API - User role is not admin:', session.user.role);
    return new NextResponse(
      JSON.stringify({ success: false, message: 'Admin access required' }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }
  
  return null; // No error, continue
}

/**
 * GET /api/admin/configs
 * Get all configurations or specific category
 */
export async function GET(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {

    await connectDB();

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    if (category) {
      if (!VALID_CATEGORIES.includes(category)) {
        return NextResponse.json(
          { success: false, message: 'Invalid category' },
          { status: 400 }
        );
      }

      const config = await getConfigByCategory(category);
      
      if (!config) {
        return NextResponse.json({
          success: true,
          data: null,
          message: 'Configuration not found'
        });
      }

      return NextResponse.json({
        success: true,
        data: config
      });
    }

    // Get all configs
    const configs = await getAllConfigs();
    
    return NextResponse.json({
      success: true,
      data: configs
    });
  } catch (error) {
    console.error('Error getting configs:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to get configurations', error: error.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/configs
 * Create or update configuration by category
 */
export async function POST(request) {
  // Check authentication
  const authError = await requireAuth();
  if (authError) return authError;

  try {
    const session = await getServerSession(authOptions);
    
    await connectDB();

    const body = await request.json();
    const { category, updates } = body;

    if (!category || !VALID_CATEGORIES.includes(category)) {
      return NextResponse.json(
        { success: false, message: 'Valid category is required' },
        { status: 400 }
      );
    }

    if (!updates || typeof updates !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Updates object is required' },
        { status: 400 }
      );
    }

    // Validate default_provider for ai_apis (only one can be default)
    if (category === 'ai_apis') {
      const defaultProvider = updates.default_provider;
      
      // Validate default_provider value
      if (defaultProvider !== undefined && defaultProvider !== null && defaultProvider !== '' && !['openai', 'gemini'].includes(defaultProvider)) {
        return NextResponse.json(
          { success: false, message: 'Invalid default_provider. Must be "openai", "gemini", or empty string.' },
          { status: 400 }
        );
      }

      // Ensure only one provider can be set as default
      if (defaultProvider === 'openai') {
        // Validate OpenAI config is complete if setting as default
        const openaiConfig = updates.openai;
        if (!openaiConfig || !openaiConfig.api_key || !openaiConfig.base_url || !openaiConfig.model) {
          return NextResponse.json(
            { success: false, message: 'Cannot set OpenAI as default: API key, base URL, and model must be configured.' },
            { status: 400 }
          );
        }
      } else if (defaultProvider === 'gemini') {
        // Validate Gemini config is complete if setting as default
        const geminiConfig = updates.gemini;
        if (!geminiConfig || !geminiConfig.api_key || !geminiConfig.base_url || !geminiConfig.model) {
          return NextResponse.json(
            { success: false, message: 'Cannot set Gemini as default: API key, base URL, and model must be configured.' },
            { status: 400 }
          );
        }
      }
    }

    // Update config - use session.user.id which contains MongoDB _id
    const config = await updateConfigByCategory(category, updates, session.user.id);

    return NextResponse.json({
      success: true,
      data: config,
      message: 'Configuration updated successfully'
    });
  } catch (error) {
    console.error('Error updating config:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update configuration', error: error.message },
      { status: 500 }
    );
  }
}
