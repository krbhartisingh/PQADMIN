import { NextResponse } from 'next/server';
import { connectDB } from '../../../../lib/mongodb';
import { getConfigByCategory } from '../../../../lib/configService';
import path from 'path';
import fs from 'fs';

/**
 * GET /api/download/apk
 * Public endpoint to download the Android APK file
 * Used for payment gateway verification (Razorpay, etc.)
 * 
 * Two modes:
 * 1. Direct file serving - if APK is stored in public/downloads/
 * 2. Redirect to external URL - if APK is hosted elsewhere
 */
export async function GET(request) {
  try {
    await connectDB();

    // Get app settings config
    const appConfig = await getConfigByCategory('app_settings');
    
    // Check if external APK URL is configured
    if (appConfig?.app_settings?.apk_download_url) {
      // Redirect to external APK URL (Google Drive, Firebase Storage, etc.)
      return NextResponse.redirect(appConfig.app_settings.apk_download_url, 302);
    }

    // Otherwise, serve the APK file from public/downloads/ directory
    const apkFileName = appConfig?.app_settings?.apk_file_name || 'padhaq.apk';
    const apkPath = path.join(process.cwd(), 'public', 'downloads', apkFileName);

    // Check if file exists
    if (!fs.existsSync(apkPath)) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'APK file not found. Please upload the APK or configure the download URL in app settings.',
          hint: 'Upload APK to public/downloads/ folder or set apk_download_url in app settings config'
        },
        { status: 404 }
      );
    }

    // Read the file
    const fileBuffer = fs.readFileSync(apkPath);
    const stats = fs.statSync(apkPath);

    // Return the APK file
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Disposition': `attachment; filename="${apkFileName}"`,
        'Content-Length': stats.size.toString(),
        'Cache-Control': 'public, max-age=86400', // Cache for 24 hours
      },
    });

  } catch (error) {
    console.error('Error serving APK file:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to download APK file',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/download/apk?info=true
 * Returns APK information without downloading
 */
export async function HEAD(request) {
  try {
    await connectDB();

    const appConfig = await getConfigByCategory('app_settings');
    const apkFileName = appConfig?.app_settings?.apk_file_name || 'padhaq.apk';
    const apkPath = path.join(process.cwd(), 'public', 'downloads', apkFileName);

    if (!fs.existsSync(apkPath)) {
      return new NextResponse(null, { status: 404 });
    }

    const stats = fs.statSync(apkPath);

    return new NextResponse(null, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Length': stats.size.toString(),
        'Last-Modified': stats.mtime.toUTCString(),
      },
    });

  } catch (error) {
    return new NextResponse(null, { status: 500 });
  }
}

