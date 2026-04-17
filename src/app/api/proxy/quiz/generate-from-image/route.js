import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb';
import { APIAuthMiddleware } from '../../../../../lib/auth-middleware';
import {
  extractTextFromImageProxy,
  generateQuizWithOpenAIProxy,
  generateQuizWithGeminiProxy
} from '../../../../../services/proxyServices';

/**
 * POST /api/proxy/quiz/generate-from-image
 * Optimized endpoint: Extracts text from image AND generates quiz in one call
 * All processing happens server-side for security and performance
 * 
 * Request body:
 * {
 *   image: "base64encodedimage...",
 *   options: {
 *     numQuestions: 5,
 *     language: "english",
 *     difficulty: "medium",
 *     aiProvider: "openai" | "gemini"
 *   }
 * }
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

    // Parse request body
    const body = await request.json();
    const { image, options = {} } = body;

    // Validation
    if (!image) {
      return NextResponse.json(
        { success: false, message: 'Image data is required' },
        { status: 400 }
      );
    }

    // Validate base64 format (basic check)
    if (!image.match(/^data:image\/[a-z]+;base64,/) && !image.match(/^[A-Za-z0-9+/=]+$/)) {
      return NextResponse.json(
        { success: false, message: 'Invalid image format. Expected base64 encoded image' },
        { status: 400 }
      );
    }

    // Clean base64 string (remove data URL prefix if present)
    const imageBase64 = image.replace(/^data:image\/[a-z]+;base64,/, '');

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

    if (!['english', 'hindi'].includes(quizOptions.language)) {
      return NextResponse.json(
        { success: false, message: 'Language must be english or hindi' },
        { status: 400 }
      );
    }

    if (!['easy', 'medium', 'hard'].includes(quizOptions.difficulty)) {
      return NextResponse.json(
        { success: false, message: 'Difficulty must be easy, medium, or hard' },
        { status: 400 }
      );
    }

    // Step 1: Extract text from image (server-to-server)
    console.log('🔍 Step 1: Extracting text from image...');
    let extractedText;
    try {
      const visionResult = await extractTextFromImageProxy(imageBase64, 'production');
      extractedText = visionResult.extractedText;
      console.log(`✅ Text extracted: ${extractedText.length} characters, ${visionResult.wordCount} words`);
    } catch (error) {
      console.error('❌ Vision API error:', error);
      return NextResponse.json(
        { 
          success: false, 
          message: 'Failed to extract text from image', 
          error: error.message,
          step: 'text_extraction'
        },
        { status: 500 }
      );
    }

    // Validate extracted text
    if (!extractedText || extractedText.trim().length < 20) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Text extracted from image is too short to generate meaningful quiz questions. Please use a clearer image with more text.',
          extractedText: extractedText.substring(0, 100)
        },
        { status: 400 }
      );
    }

    // Step 2: Generate quiz from text (server-to-server)
    console.log(`🤖 Step 2: Generating quiz using ${quizOptions.aiProvider}...`);
    let quizResult;
    try {
      if (quizOptions.aiProvider === 'gemini') {
        quizResult = await generateQuizWithGeminiProxy(extractedText, quizOptions, 'production');
      } else {
        quizResult = await generateQuizWithOpenAIProxy(extractedText, quizOptions, 'production');
      }
      console.log(`✅ Quiz generated: ${quizResult.quiz.questions.length} questions`);
    } catch (error) {
      console.error('❌ AI API error:', error);
      return NextResponse.json(
        { 
          success: false, 
          message: `Failed to generate quiz using ${quizOptions.aiProvider}`, 
          error: error.message,
          step: 'quiz_generation',
          extractedText: extractedText.substring(0, 200) // Include some text for debugging
        },
        { status: 500 }
      );
    }

    // Return complete quiz result
    return NextResponse.json({
      success: true,
      data: {
        quiz: quizResult.quiz,
        extractedText: extractedText, // Include extracted text for user reference
        options: quizOptions,
        usage: quizResult.usage,
        generatedAt: new Date().toISOString()
      },
      message: 'Quiz generated successfully'
    });

  } catch (error) {
    console.error('❌ Proxy endpoint error:', error);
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

