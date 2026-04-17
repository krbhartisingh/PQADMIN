import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb.js';
import { APIAuthMiddleware } from '../../../../../lib/auth-middleware.js';
import { getConfigByCategory } from '../../../../../lib/configService.js';

/**
 * GET /api/user/config/aiapikeys
 * Lightweight endpoint to get AI API keys and Vision API keys for mobile app
 * Returns only necessary config: default provider, API keys, base URLs, models
 * Optimized for fast response - minimal data transfer
 */
export async function GET(request) {
  try {
    // Authenticate user
    let user = null;
    try {
      user = await APIAuthMiddleware.authenticateUser(request);
    } catch (error) {
      return NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      );
    }

    if (!user || !user._id) {
      return NextResponse.json(
        { success: false, message: 'Invalid authentication' },
        { status: 401 }
      );
    }

    await connectDB();

    // Get AI APIs config
    const aiConfig = await getConfigByCategory('ai_apis');
    
    // Get Vision API config
    const visionConfig = await getConfigByCategory('vision');

    // Validate that we have the necessary configurations
    if (!aiConfig || !aiConfig.ai_apis) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'AI API configuration not available. Please contact administrator.' 
        },
        { status: 503 }
      );
    }

    if (!visionConfig || !visionConfig.vision) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Vision API configuration not available. Please contact administrator.' 
        },
        { status: 503 }
      );
    }

    const { default_provider, gemini, openai } = aiConfig.ai_apis;
    const { api_key: visionApiKey, base_url: visionBaseUrl } = visionConfig.vision;

    // Validate default provider
    if (!default_provider || (default_provider !== 'openai' && default_provider !== 'gemini')) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'No default AI provider configured. Please contact administrator.' 
        },
        { status: 503 }
      );
    }

    // Get default provider config
    const defaultProviderConfig = default_provider === 'openai' ? openai : gemini;

    // Validate default provider has all required fields
    if (!defaultProviderConfig || 
        !defaultProviderConfig.api_key || 
        !defaultProviderConfig.base_url || 
        !defaultProviderConfig.model) {
      return NextResponse.json(
        { 
          success: false, 
          message: `Default ${default_provider} provider configuration is incomplete. Please contact administrator.` 
        },
        { status: 503 }
      );
    }

    // Validate Vision API has required fields
    if (!visionApiKey || !visionBaseUrl) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Vision API configuration is incomplete. Please contact administrator.' 
        },
        { status: 503 }
      );
    }

    // Build lightweight response - send plain text keys
    const response = {
      success: true,
      data: {
        // Default AI provider config
        ai: {
          provider: default_provider, // 'openai' or 'gemini'
          api_key: defaultProviderConfig.api_key,
          base_url: defaultProviderConfig.base_url,
          model: defaultProviderConfig.model
        },
        // Vision API config
        vision: {
          api_key: visionApiKey,
          base_url: visionBaseUrl
        },
        // Cache timestamp (client can use this to determine if refresh needed)
        cached_at: new Date().toISOString()
      },
      message: 'API keys retrieved successfully'
    };

    return NextResponse.json(response, {
      status: 200,
      headers: {
        'Cache-Control': 'private, no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

  } catch (error) {
    console.error('Get AI API keys error:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to retrieve API keys',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}

