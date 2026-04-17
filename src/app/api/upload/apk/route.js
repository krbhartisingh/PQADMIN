import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../auth/[...nextauth]/route.js';

// Set max duration for upload (important for large files)
export const maxDuration = 60; // 60 seconds

// Helper function to check authentication and admin role
async function requireAdmin() {
  const session = await getServerSession(authOptions);
  
  if (!session || !session.user) {
    return new NextResponse(
      JSON.stringify({ success: false, message: 'Authentication required' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }
  
  // Check if user is admin
  if (session.user.role !== 'admin') {
    return new NextResponse(
      JSON.stringify({ success: false, message: 'Admin access required' }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }
  
  return null; // No error, continue
}

/**
 * POST /api/upload/apk
 * Upload APK file for app download
 * Admin only endpoint
 */
export async function POST(request) {
  // Check authentication - admin only
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const session = await getServerSession(authOptions);

    const formData = await request.formData();
    const file = formData.get('apk');

    if (!file) {
      return NextResponse.json(
        { success: false, message: 'No APK file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    if (!file.name.endsWith('.apk')) {
      return NextResponse.json(
        { success: false, message: 'File must be an APK file (.apk)' },
        { status: 400 }
      );
    }

    // Validate file size (max 100MB)
    const maxSize = 100 * 1024 * 1024; // 100MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { 
          success: false, 
          message: `File size exceeds maximum allowed size of 100MB. Your file: ${(file.size / (1024 * 1024)).toFixed(2)}MB` 
        },
        { status: 400 }
      );
    }

    // Create downloads directory if it doesn't exist
    const uploadsDir = path.join(process.cwd(), 'public', 'downloads');
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true });
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Save with original name or default name
    const fileName = formData.get('fileName') || 'padhaq.apk';
    const filePath = path.join(uploadsDir, fileName);

    // Write file
    await writeFile(filePath, buffer);

    return NextResponse.json({
      success: true,
      message: 'APK uploaded successfully',
      data: {
        fileName: fileName,
        fileSize: file.size,
        fileSizeMB: (file.size / (1024 * 1024)).toFixed(2),
        downloadUrl: `/api/download/apk`,
        uploadedAt: new Date().toISOString(),
        uploadedBy: session?.user?.name || session?.user?.email || 'Admin'
      }
    });

  } catch (error) {
    console.error('Error uploading APK:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to upload APK file',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/upload/apk
 * Delete APK file
 * Admin only endpoint
 */
export async function DELETE(request) {
  // Check authentication - admin only
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const session = await getServerSession(authOptions);

    const { searchParams } = new URL(request.url);
    const fileName = searchParams.get('fileName') || 'padhaq.apk';

    const filePath = path.join(process.cwd(), 'public', 'downloads', fileName);

    // Check if file exists
    if (!existsSync(filePath)) {
      return NextResponse.json(
        { success: false, message: 'APK file not found' },
        { status: 404 }
      );
    }

    // Delete file
    const { unlink } = await import('fs/promises');
    await unlink(filePath);

    return NextResponse.json({
      success: true,
      message: 'APK deleted successfully',
      data: {
        fileName: fileName,
        deletedAt: new Date().toISOString(),
        deletedBy: session?.user?.name || session?.user?.email || 'Admin'
      }
    });

  } catch (error) {
    console.error('Error deleting APK:', error);
    
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to delete APK file',
        error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      },
      { status: 500 }
    );
  }
}

