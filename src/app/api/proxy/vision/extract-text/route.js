import { NextResponse } from 'next/server';
import { connectDB } from '../../../../../lib/mongodb';
import { APIAuthMiddleware } from '../../../../../lib/auth-middleware';
import { extractTextFromImageProxy } from '../../../../../services/proxyServices';

/**
 * POST /api/proxy/vision/extract-text
 * Extract text from image using Google Cloud Vision API
 * Separate endpoint if you need text extraction without quiz generation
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
    const { image } = body;

    // Validation
    if (!image) {
      return NextResponse.json(
        { success: false, message: 'Image data is required' },
        { status: 400 }
      );
    }

    // Clean base64 string
    const imageBase64 = image.replace(/^data:image\/[a-z]+;base64,/, '');

    // Extract text
    const result = await extractTextFromImageProxy(imageBase64, 'production');

    return NextResponse.json({
      success: true,
      data: result,
      message: 'Text extracted successfully'
    });

  } catch (error) {
    console.error('Vision proxy error:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to extract text from image', 
        error: error.message 
      },
      { status: 500 }
    );
  }
}

