import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/mongodb';
import { getConfigByCategory } from '../../../../lib/configService';
import path from 'path';
import fs from 'fs';

/**
 * GET /api/download/info
 * Public endpoint to get APK download information
 * Returns download URL, version, size, etc.
 */
export async function GET(request) {
  try {
    await connectDB();

    // Get app settings config
    const appConfig = await getConfigByCategory('app_settings');
    
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 
                    process.env.NEXTAUTH_URL || 
                    `${request.nextUrl.protocol}//${request.nextUrl.host}`;

    // Build response data
    const responseData = {
      success: true,
      data: {
        download_url: `${baseUrl}/api/download/apk`,
        app_name: 'PadhaQ',
        package_name: 'com.padhaq.app',
        version: appConfig?.app_settings?.min_version_android || '1.0.0',
        version_code: appConfig?.app_settings?.version_code || 1,
        play_store_url: appConfig?.app_settings?.play_store_url || 'https://play.google.com/store/apps/details?id=com.padhaq.app',
      }
    };

    // If using external URL
    if (appConfig?.app_settings?.apk_download_url) {
      responseData.data.external_url = appConfig.app_settings.apk_download_url;
      responseData.data.hosting_type = 'external';
    } else {
      // Check local file
      const apkFileName = appConfig?.app_settings?.apk_file_name || 'padhaq.apk';
      const apkPath = path.join(process.cwd(), 'public', 'downloads', apkFileName);
      
      if (fs.existsSync(apkPath)) {
        const stats = fs.statSync(apkPath);
        responseData.data.file_size = stats.size;
        responseData.data.file_size_mb = (stats.size / (1024 * 1024)).toFixed(2);
        responseData.data.last_modified = stats.mtime;
        responseData.data.hosting_type = 'local';
        responseData.data.file_name = apkFileName;
      } else {
        responseData.data.hosting_type = 'not_configured';
        responseData.data.error = 'APK file not found';
      }
    }

    return NextResponse.json(responseData, {
      headers: {
        'Cache-Control': 'public, max-age=300', // Cache for 5 minutes
      }
    });

  } catch (error) {
    console.error('Error getting APK info:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to get APK information',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      },
      { status: 500 }
    );
  }
}

