import { NextResponse } from 'next/server';
import { connectDB } from '../../../lib/mongodb.js';
import { AppConfig } from '../../../models/index.js';

/**
 * GET /api/app-ads.txt
 * Serves the app-ads.txt file content for AdMob verification
 * Public endpoint - no authentication required
 */
export async function GET(request) {
  try {
    await connectDB();

    // Get ads configuration
    const adsConfig = await AppConfig.findOne({ category: 'ads' });

    if (!adsConfig || !adsConfig.ads || !adsConfig.ads.app_ads_txt_content) {
      // Return default content if not configured
      return new NextResponse(
        'google.com, pub-7983537582023679, DIRECT, f08c47fec0942fa0',
        {
          status: 200,
          headers: {
            'Content-Type': 'text/plain',
            'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
          },
        }
      );
    }

    // Return configured content
    return new NextResponse(
      adsConfig.ads.app_ads_txt_content,
      {
        status: 200,
        headers: {
          'Content-Type': 'text/plain',
          'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
        },
      }
    );

  } catch (error) {
    console.error('Error serving app-ads.txt:', error);
    
    // Return default content on error
    return new NextResponse(
      'google.com, pub-7983537582023679, DIRECT, f08c47fec0942fa0',
      {
        status: 200,
        headers: {
          'Content-Type': 'text/plain',
        },
      }
    );
  }
}

