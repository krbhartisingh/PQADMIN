/**
 * Image Upload Service
 * Handles image uploads to the server
 */

export class UploadService {
  /**
   * Upload an image file
   * @param {File} file - The image file to upload
   * @param {Object} options - Upload options
   * @param {string} options.title - Title for filename generation
   * @returns {Promise<Object>} Upload result
   */
  static async uploadImage(file, options = {}) {
    try {
      // Validate file
      if (!file) {
        throw new Error('No file provided');
      }

      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        throw new Error('Invalid file type. Only images are allowed.');
      }

      // Validate file size (5MB limit by default)
      const maxSize = options.maxSize || 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        throw new Error(`File too large. Maximum size is ${Math.round(maxSize / 1024 / 1024)}MB.`);
      }

      // Create FormData
      const formData = new FormData();
      formData.append('upload', file);
      
      // Add title if provided
      if (options.title) {
        formData.append('title', options.title);
      }

      // Upload to server
      const response = await fetch('/api/upload/image', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Upload failed');
      }

      if (!result.success) {
        throw new Error(result.message || 'Upload failed');
      }

      return {
        success: true,
        url: result.url,
        fileName: result.fileName,
        size: result.size,
        type: result.type
      };

    } catch (error) {
      console.error('Upload service error:', error);
      return {
        success: false,
        error: error.message || 'Upload failed'
      };
    }
  }

  /**
   * Upload multiple images
   * @param {File[]} files - Array of image files
   * @param {Object} options - Upload options
   * @returns {Promise<Object[]>} Array of upload results
   */
  static async uploadMultipleImages(files, options = {}) {
    try {
      const uploadPromises = files.map(file => this.uploadImage(file, options));
      const results = await Promise.all(uploadPromises);
      
      return results;
    } catch (error) {
      console.error('Multiple upload error:', error);
      return files.map(() => ({
        success: false,
        error: error.message || 'Upload failed'
      }));
    }
  }

  /**
   * Validate image file
   * @param {File} file - The file to validate
   * @param {Object} options - Validation options
   * @returns {Object} Validation result
   */
  static validateImage(file, options = {}) {
    const errors = [];

    if (!file) {
      errors.push('No file provided');
      return { isValid: false, errors };
    }

    // Check file type
    const allowedTypes = options.allowedTypes || ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      errors.push(`Invalid file type. Allowed types: ${allowedTypes.join(', ')}`);
    }

    // Check file size
    const maxSize = options.maxSize || 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      errors.push(`File too large. Maximum size is ${Math.round(maxSize / 1024 / 1024)}MB.`);
    }

    // Check dimensions if provided
    if (options.minWidth || options.minHeight || options.maxWidth || options.maxHeight) {
      // Note: This would require reading the image to get dimensions
      // For now, we'll skip dimension validation
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Get file size in human readable format
   * @param {number} bytes - File size in bytes
   * @returns {string} Human readable file size
   */
  static formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Generate preview URL for image
   * @param {File} file - The image file
   * @returns {string} Preview URL
   */
  static generatePreviewUrl(file) {
    if (!file) return null;
    return URL.createObjectURL(file);
  }

  /**
   * Revoke preview URL to free memory
   * @param {string} url - The preview URL to revoke
   */
  static revokePreviewUrl(url) {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }
}
