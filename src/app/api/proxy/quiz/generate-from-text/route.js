import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb';
import { APIAuthMiddleware } from '../../../../../lib/auth-middleware';
import {
  generateQuizWithOpenAIProxy,
  generateQuizWithGeminiProxy
} from '../../../../../services/proxyServices';

/**
 * POST /api/proxy/quiz/generate-from-text
 * Generate quiz from already extracted text
 * Useful if user wants to edit text before generating quiz
 */
export async function POST(request) {
  try {
    // Authenticate user
    let user = null;
    try {
      user = await APIAuthMiddleware.authenticateUser(request);
    } catch (authError) {
      return NextResponse.json(
        { success: false, message: 'Authentication required', error: authError.message },
        { status: 401 }
      );
    }

    await connectDB();

    const body = await request.json();
    const { text, options = {} } = body;

    // Validation
    if (!text || text.trim().length < 20) {
      return NextResponse.json(
        { success: false, message: 'Text is required and must be at least 20 characters' },
        { status: 400 }
      );
    }

    // Get default provider from config if not specified
    let aiProvider = options.aiProvider;
    
    if (!aiProvider) {
      const { getConfigByCategory } = await import('../../../../../lib/configService');
      const aiConfig = await getConfigByCategory('ai_apis', false);
      
      if (!aiConfig || !aiConfig.ai_apis || !aiConfig.ai_apis.default_provider) {
        return NextResponse.json(
          { 
            success: false, 
            message: 'No AI provider specified and no default provider configured. Please specify aiProvider in request or configure a default provider in admin panel.' 
          },
          { status: 400 }
        );
      }
      
      const defaultProvider = aiConfig.ai_apis.default_provider;
      
      if (defaultProvider !== 'openai' && defaultProvider !== 'gemini') {
        return NextResponse.json(
          { 
            success: false, 
            message: 'No AI provider specified and no valid default provider configured. Please specify aiProvider in request or configure a default provider in admin panel.' 
          },
          { status: 400 }
        );
      }
      
      aiProvider = defaultProvider;
    }

    // Validate aiProvider
    if (aiProvider !== 'openai' && aiProvider !== 'gemini') {
      return NextResponse.json(
        { success: false, message: 'Invalid aiProvider. Must be "openai" or "gemini".' },
        { status: 400 }
      );
    }

    // Default options
    const quizOptions = {
      numQuestions: options.numQuestions || 5,
      language: options.language || 'english',
      difficulty: options.difficulty || 'medium',
      aiProvider: aiProvider
    };

    // Validate options
    if (![5, 10].includes(quizOptions.numQuestions)) {
      return NextResponse.json(
        { success: false, message: 'Number of questions must be 5 or 10' },
        { status: 400 }
      );
    }

    // Generate quiz
    let quizResult;
    try {
      if (quizOptions.aiProvider === 'gemini') {
        quizResult = await generateQuizWithGeminiProxy(text, quizOptions, 'production');
      } else {
        quizResult = await generateQuizWithOpenAIProxy(text, quizOptions, 'production');
      }
    } catch (error) {
      console.error('AI API error:', error);
      return NextResponse.json(
        { 
          success: false, 
          message: `Failed to generate quiz using ${quizOptions.aiProvider}`, 
          error: error.message
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        quiz: quizResult.quiz,
        options: quizOptions,
        usage: quizResult.usage,
        generatedAt: new Date().toISOString()
      },
      message: 'Quiz generated successfully'
    });

  } catch (error) {
    console.error('Quiz generation proxy error:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Internal server error', 
        error: error.message 
      },
      { status: 500 }
    );
  }
}

