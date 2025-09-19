'use client';

import { useState, useRef, useCallback } from 'react';
import { CloudArrowUpIcon, XMarkIcon, PhotoIcon } from '@heroicons/react/24/outline';

interface UploadedImage {
  id: string;
  url: string;
  thumbnailUrl: string;
  alt: string;
  width: number;
  height: number;
  size: number;
  filename: string;
}

interface ImageUploadProps {
  onUpload: (images: UploadedImage[]) => void;
  onRemove?: (image: UploadedImage) => void;
  maxFiles?: number;
  maxFileSize?: number; // in MB
  acceptedTypes?: string[];
  existingImages?: UploadedImage[];
  className?: string;
  disabled?: boolean;
}

export default function ImageUpload({
  onUpload,
  onRemove,
  maxFiles = 10,
  maxFileSize = 10,
  acceptedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  existingImages = [],
  className = '',
  disabled = false,
}: ImageUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): string | null => {
    if (!acceptedTypes.includes(file.type)) {
      return `${file.name}: Loại file không được hỗ trợ. Chỉ chấp nhận: ${acceptedTypes.join(', ')}`;
    }

    if (file.size > maxFileSize * 1024 * 1024) {
      return `${file.name}: File quá lớn. Tối đa ${maxFileSize}MB`;
    }

    if (existingImages.length >= maxFiles) {
      return `Đã đạt giới hạn tối đa ${maxFiles} hình ảnh`;
    }

    return null;
  };

  const uploadFile = async (file: File): Promise<UploadedImage | null> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('alt', file.name.split('.')[0]);

    const fileId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    try {
      // Simulate progress
      setUploadProgress(prev => ({ ...prev, [fileId]: 0 }));

      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          const current = prev[fileId] || 0;
          if (current < 90) {
            return { ...prev, [fileId]: current + 10 };
          }
          return prev;
        });
      }, 200);

      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Upload failed');
      }

      const result = await response.json();

      setUploadProgress(prev => ({ ...prev, [fileId]: 100 }));

      // Remove progress after a short delay
      setTimeout(() => {
        setUploadProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[fileId];
          return newProgress;
        });
      }, 1000);

      return {
        id: result.id,
        url: result.url,
        thumbnailUrl: result.thumbnailUrl,
        alt: result.alt,
        width: result.width,
        height: result.height,
        size: result.size,
        filename: result.filename,
      };
    } catch (error) {
      clearInterval(progressInterval);
      setUploadProgress(prev => {
        const newProgress = { ...prev };
        delete newProgress[fileId];
        return newProgress;
      });
      throw error;
    }
  };

  const handleFiles = useCallback(async (files: FileList) => {
    if (disabled) return;

    const fileArray = Array.from(files);
    const newErrors: string[] = [];
    const validFiles: File[] = [];

    // Validate files
    fileArray.forEach(file => {
      const error = validateFile(file);
      if (error) {
        newErrors.push(error);
      } else {
        validFiles.push(file);
      }
    });

    setErrors(newErrors);

    if (validFiles.length === 0) return;

    setUploading(true);

    try {
      const uploadPromises = validFiles.map(file => uploadFile(file));
      const uploadedImages = await Promise.all(uploadPromises);
      const successfulUploads = uploadedImages.filter(img => img !== null) as UploadedImage[];

      if (successfulUploads.length > 0) {
        onUpload(successfulUploads);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      setErrors(prev => [...prev, errorMessage]);
    } finally {
      setUploading(false);
    }
  }, [disabled, existingImages.length, maxFiles, maxFileSize, acceptedTypes, onUpload]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;

    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, [disabled]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (disabled) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, [disabled, handleFiles]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  };

  const openFileDialog = () => {
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const clearErrors = () => {
    setErrors([]);
  };

  return (
    <div className={className}>
      {/* Error Display */}
      {errors.length > 0 && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex justify-between items-start">
            <div className="flex">
              <div className="flex-shrink-0">
                <XMarkIcon className="h-5 w-5 text-red-400" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">
                  Upload errors:
                </h3>
                <div className="mt-2 text-sm text-red-700">
                  <ul className="list-disc pl-5 space-y-1">
                    {errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            <button
              onClick={clearErrors}
              className="text-red-400 hover:text-red-500"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Upload Area */}
      <div
        className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          dragActive
            ? 'border-blue-400 bg-blue-50'
            : disabled
            ? 'border-gray-200 bg-gray-50'
            : 'border-gray-300 hover:border-gray-400'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={acceptedTypes.join(',')}
          onChange={handleInputChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          disabled={disabled}
        />

        <div className="space-y-2">
          <CloudArrowUpIcon className={`mx-auto h-12 w-12 ${
            disabled ? 'text-gray-300' : 'text-gray-400'
          }`} />

          <div className="space-y-1">
            <p className={`text-sm ${disabled ? 'text-gray-400' : 'text-gray-600'}`}>
              {dragActive ? (
                'Thả file vào đây...'
              ) : (
                <>
                  Kéo thả file vào đây hoặc{' '}
                  <button
                    type="button"
                    onClick={openFileDialog}
                    disabled={disabled}
                    className="text-blue-600 hover:text-blue-500 font-medium"
                  >
                    chọn file
                  </button>
                </>
              )}
            </p>
            <p className="text-xs text-gray-500">
              PNG, JPG, WebP tối đa {maxFileSize}MB
            </p>
            <p className="text-xs text-gray-500">
              Tối đa {maxFiles} hình ảnh
            </p>
          </div>
        </div>

        {uploading && (
          <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
              <p className="text-sm text-gray-600">Đang upload...</p>
            </div>
          </div>
        )}
      </div>

      {/* Upload Progress */}
      {Object.keys(uploadProgress).length > 0 && (
        <div className="mt-4 space-y-2">
          {Object.entries(uploadProgress).map(([fileId, progress]) => (
            <div key={fileId} className="bg-gray-50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-700">Uploading...</span>
                <span className="text-sm text-gray-500">{progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Existing Images */}
      {existingImages.length > 0 && (
        <div className="mt-6">
          <h4 className="text-sm font-medium text-gray-900 mb-3">
            Uploaded Images ({existingImages.length}/{maxFiles})
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {existingImages.map((image, index) => (
              <div key={image.id} className="relative group">
                <div className="aspect-w-1 aspect-h-1 bg-gray-200 rounded-lg overflow-hidden">
                  <img
                    src={image.thumbnailUrl || image.url}
                    alt={image.alt}
                    className="w-full h-full object-cover group-hover:opacity-75 transition-opacity"
                  />
                </div>

                {/* Image Info */}
                <div className="mt-2 space-y-1">
                  <p className="text-xs text-gray-900 truncate" title={image.alt}>
                    {image.alt}
                  </p>
                  <p className="text-xs text-gray-500">
                    {image.width} × {image.height}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatFileSize(image.size)}
                  </p>
                </div>

                {/* Remove Button */}
                {onRemove && !disabled && (
                  <button
                    onClick={() => onRemove(image)}
                    className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                    title="Remove image"
                  >
                    <XMarkIcon className="h-3 w-3" />
                  </button>
                )}

                {/* Image Order */}
                <div className="absolute top-2 left-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
                  #{index + 1}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Gallery View Button */}
      {existingImages.length > 0 && (
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => {
              // This would open a gallery modal
              console.log('Open gallery view');
            }}
            className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            disabled={disabled}
          >
            <PhotoIcon className="h-4 w-4 mr-2" />
            View Gallery
          </button>
        </div>
      )}
    </div>
  );
}

// Simplified upload component for single image
export function SingleImageUpload({
  onUpload,
  onRemove,
  existingImage,
  className = '',
  disabled = false,
}: {
  onUpload: (image: UploadedImage) => void;
  onRemove?: () => void;
  existingImage?: UploadedImage;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <ImageUpload
      onUpload={(images) => {
        if (images.length > 0) {
          onUpload(images[0]);
        }
      }}
      onRemove={onRemove ? () => {
        if (existingImage) {
          onRemove();
        }
      } : undefined}
      maxFiles={1}
      existingImages={existingImage ? [existingImage] : []}
      className={className}
      disabled={disabled}
    />
  );
}