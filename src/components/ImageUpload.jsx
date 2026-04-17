'use client';

import React, { useState, useRef, useCallback } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Upload, X, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { UploadService } from '../services/uploadService';
import { toast } from 'sonner';

export default function ImageUpload({
  value = '',
  onChange,
  placeholder = 'Click to upload image',
  accept = 'image/*',
  maxSize = 5 * 1024 * 1024, // 5MB
  allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
  className = '',
  disabled = false,
  showPreview = true,
  aspectRatio = null, // e.g., '16/9', '1/1', '4/3'
  required = false,
  title = '' // Title for filename generation
}) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(value);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  // Handle file selection
  const handleFileSelect = useCallback(async (file) => {
    if (!file) return;

    setError('');
    setUploading(true);

    try {
      // Validate file
      const validation = UploadService.validateImage(file, {
        allowedTypes,
        maxSize
      });

      if (!validation.isValid) {
        setError(validation.errors[0]);
        setUploading(false);
        return;
      }

      // Upload file
      const result = await UploadService.uploadImage(file, { maxSize, title });

      if (result.success) {
        setPreview(result.url);
        onChange(result.url);
        toast.success('Image uploaded successfully');
      } else {
        setError(result.error);
        toast.error(result.error);
      }
    } catch (error) {
      console.error('Upload error:', error);
      setError(error.message || 'Upload failed');
      toast.error(error.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }, [onChange, allowedTypes, maxSize]);

  // Handle file input change
  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  // Handle drag and drop
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (disabled || uploading) return;

    const files = Array.from(e.dataTransfer.files);
    const imageFile = files.find(file => file.type.startsWith('image/'));
    
    if (imageFile) {
      handleFileSelect(imageFile);
    } else {
      setError('Please select an image file');
    }
  };

  // Handle click to select file
  const handleClick = () => {
    if (!disabled && !uploading) {
      fileInputRef.current?.click();
    }
  };

  // Handle remove image
  const handleRemove = (e) => {
    e.stopPropagation();
    setPreview('');
    onChange('');
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Handle URL input change
  const handleUrlChange = (e) => {
    const url = e.target.value;
    setPreview(url);
    onChange(url);
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Upload Area */}
      <div
        className={`
          relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
          ${error ? 'border-red-300 bg-red-50' : 'border-gray-300 hover:border-gray-400'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          ${uploading ? 'opacity-50 cursor-wait' : ''}
          ${aspectRatio ? 'aspect-[16/9]' : ''}
        `}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleInputChange}
          className="hidden"
          disabled={disabled || uploading}
        />

        {uploading ? (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
            <p className="text-sm text-gray-600">Uploading...</p>
          </div>
        ) : preview ? (
          <div className="relative">
            <img
              src={preview}
              alt="Preview"
              className="max-h-32 w-auto mx-auto rounded"
            />
            {!disabled && (
              <button
                type="button"
                onClick={handleRemove}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full">
            <Upload className="h-8 w-8 text-gray-400 mb-2" />
            <p className="text-sm text-gray-600 mb-1">{placeholder}</p>
            <p className="text-xs text-gray-500">
              Drag & drop or click to select
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Max size: {UploadService.formatFileSize(maxSize)}
            </p>
          </div>
        )}
      </div>

      {/* URL Input */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">
          Or enter image URL
        </label>
        <div className="flex gap-2">
          <Input
            type="text"
            value={preview}
            onChange={handleUrlChange}
            placeholder="https://example.com/image.jpg or /uploads/image.jpg"
            disabled={disabled || uploading}
            className="flex-1"
          />
          {preview && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRemove}
              disabled={disabled || uploading}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-2 text-sm text-red-600">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      {/* File Info */}
      {preview && !error && (
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <ImageIcon className="h-4 w-4" />
          <span>Image selected</span>
          {required && <span className="text-red-500">*</span>}
        </div>
      )}
    </div>
  );
}
