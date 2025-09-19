'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { XMarkIcon, PlusIcon } from '@heroicons/react/24/outline';
import { z } from 'zod';

interface Location {
  id: string;
  name: string;
  country: string;
  slug: string;
}

interface TourImage {
  id?: string;
  url: string;
  alt: string;
  width: number;
  height: number;
  orderIndex: number;
}

interface Tour {
  id?: string;
  title: string;
  slug?: string;
  summary: string;
  descriptionMd: string;
  basePrice: number;
  currency: string;
  durationDays: number;
  isActive: boolean;
  locationIds: string[];
  images: TourImage[];
}

interface TourFormProps {
  tour?: Tour;
  locations: Location[];
  onSubmit?: (data: Tour) => Promise<void>;
  isLoading?: boolean;
  className?: string;
}

const tourSchema = z.object({
  title: z.string().min(5, 'Tiêu đề phải có ít nhất 5 ký tự'),
  summary: z.string().min(10, 'Tóm tắt phải có ít nhất 10 ký tự'),
  descriptionMd: z.string().min(50, 'Mô tả phải có ít nhất 50 ký tự'),
  basePrice: z.number().min(1, 'Giá phải lớn hơn 0'),
  currency: z.string().min(3, 'Mã tiền tệ không hợp lệ'),
  durationDays: z.number().min(1, 'Số ngày phải lớn hơn 0'),
  locationIds: z.array(z.string()).min(1, 'Phải chọn ít nhất 1 điểm đến'),
  images: z.array(z.object({
    url: z.string().url('URL hình ảnh không hợp lệ'),
    alt: z.string().min(1, 'Alt text không được để trống'),
    width: z.number().min(1),
    height: z.number().min(1),
  })).optional(),
});

export default function TourForm({
  tour,
  locations,
  onSubmit,
  isLoading = false,
  className = ''
}: TourFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState<Tour>({
    title: '',
    summary: '',
    descriptionMd: '',
    basePrice: 0,
    currency: 'VND',
    durationDays: 1,
    isActive: true,
    locationIds: [],
    images: [],
    ...tour,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (tour) {
      setFormData({ ...tour });
    }
  }, [tour]);

  const handleInputChange = (field: keyof Tour, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleLocationChange = (locationId: string, checked: boolean) => {
    const currentLocationIds = formData.locationIds || [];
    const newLocationIds = checked
      ? [...currentLocationIds, locationId]
      : currentLocationIds.filter(id => id !== locationId);

    handleInputChange('locationIds', newLocationIds);
  };

  const addImage = (image: TourImage) => {
    const currentImages = formData.images || [];
    const newImage = {
      ...image,
      orderIndex: currentImages.length,
    };
    handleInputChange('images', [...currentImages, newImage]);
  };

  const removeImage = (index: number) => {
    const currentImages = formData.images || [];
    const newImages = currentImages
      .filter((_, i) => i !== index)
      .map((img, i) => ({ ...img, orderIndex: i }));
    handleInputChange('images', newImages);
  };

  const moveImage = (fromIndex: number, toIndex: number) => {
    const currentImages = [...(formData.images || [])];
    const [movedImage] = currentImages.splice(fromIndex, 1);
    currentImages.splice(toIndex, 0, movedImage);

    const reorderedImages = currentImages.map((img, i) => ({ ...img, orderIndex: i }));
    handleInputChange('images', reorderedImages);
  };

  const validateForm = () => {
    try {
      tourSchema.parse({
        ...formData,
        basePrice: Number(formData.basePrice),
        durationDays: Number(formData.durationDays),
      });
      setErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            newErrors[err.path[0] as string] = err.message;
          }
        });
        setErrors(newErrors);
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsSubmitting(true);
    setErrors({});

    try {
      const submitData = {
        ...formData,
        basePrice: Number(formData.basePrice),
        durationDays: Number(formData.durationDays),
      };

      if (onSubmit) {
        await onSubmit(submitData);
      } else {
        // Default API call
        const url = tour?.id ? `/api/admin/tours/${tour.id}` : '/api/admin/tours';
        const method = tour?.id ? 'PUT' : 'POST';

        const response = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(submitData),
        });

        const result = await response.json();

        if (response.ok) {
          router.push('/admin/tours');
        } else {
          setErrors({ general: result.message || 'Có lỗi xảy ra khi lưu tour' });
        }
      }
    } catch (error) {
      setErrors({ general: 'Không thể kết nối đến server. Vui lòng thử lại.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN').format(price);
  };

  return (
    <form onSubmit={handleSubmit} className={`space-y-6 ${className}`}>
      {/* General Error */}
      {errors.general && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <p className="text-sm text-red-600">{errors.general}</p>
        </div>
      )}

      {/* Basic Information */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Thông tin cơ bản</h3>

        <div className="grid grid-cols-1 gap-4">
          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              Tiêu đề tour *
            </label>
            <input
              type="text"
              id="title"
              value={formData.title}
              onChange={(e) => handleInputChange('title', e.target.value)}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.title ? 'border-red-300' : 'border-gray-300'
              }`}
              disabled={isSubmitting || isLoading}
              placeholder="Ví dụ: Du lịch Hạ Long - Sapa 5 ngày 4 đêm"
            />
            {errors.title && (
              <p className="mt-1 text-sm text-red-600">{errors.title}</p>
            )}
          </div>

          {/* Summary */}
          <div>
            <label htmlFor="summary" className="block text-sm font-medium text-gray-700 mb-2">
              Tóm tắt *
            </label>
            <textarea
              id="summary"
              rows={3}
              value={formData.summary}
              onChange={(e) => handleInputChange('summary', e.target.value)}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.summary ? 'border-red-300' : 'border-gray-300'
              }`}
              disabled={isSubmitting || isLoading}
              placeholder="Mô tả ngắn gọn về tour..."
            />
            {errors.summary && (
              <p className="mt-1 text-sm text-red-600">{errors.summary}</p>
            )}
          </div>

          {/* Price and Duration */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="basePrice" className="block text-sm font-medium text-gray-700 mb-2">
                Giá cơ bản *
              </label>
              <div className="relative">
                <input
                  type="number"
                  id="basePrice"
                  min="0"
                  step="1000"
                  value={formData.basePrice}
                  onChange={(e) => handleInputChange('basePrice', parseFloat(e.target.value) || 0)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.basePrice ? 'border-red-300' : 'border-gray-300'
                  }`}
                  disabled={isSubmitting || isLoading}
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <span className="text-gray-500 text-sm">VND</span>
                </div>
              </div>
              {formData.basePrice > 0 && (
                <p className="mt-1 text-xs text-gray-500">
                  {formatPrice(formData.basePrice)} VND
                </p>
              )}
              {errors.basePrice && (
                <p className="mt-1 text-sm text-red-600">{errors.basePrice}</p>
              )}
            </div>

            <div>
              <label htmlFor="currency" className="block text-sm font-medium text-gray-700 mb-2">
                Tiền tệ *
              </label>
              <select
                id="currency"
                value={formData.currency}
                onChange={(e) => handleInputChange('currency', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={isSubmitting || isLoading}
              >
                <option value="VND">VND</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </div>

            <div>
              <label htmlFor="durationDays" className="block text-sm font-medium text-gray-700 mb-2">
                Số ngày *
              </label>
              <input
                type="number"
                id="durationDays"
                min="1"
                max="30"
                value={formData.durationDays}
                onChange={(e) => handleInputChange('durationDays', parseInt(e.target.value) || 1)}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.durationDays ? 'border-red-300' : 'border-gray-300'
                }`}
                disabled={isSubmitting || isLoading}
              />
              {errors.durationDays && (
                <p className="mt-1 text-sm text-red-600">{errors.durationDays}</p>
              )}
            </div>
          </div>

          {/* Status */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => handleInputChange('isActive', e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              disabled={isSubmitting || isLoading}
            />
            <label htmlFor="isActive" className="ml-2 block text-sm text-gray-700">
              Tour đang hoạt động
            </label>
          </div>
        </div>
      </div>

      {/* Locations */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Điểm đến *</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {locations.map((location) => (
            <div key={location.id} className="flex items-center">
              <input
                type="checkbox"
                id={`location-${location.id}`}
                checked={formData.locationIds?.includes(location.id) || false}
                onChange={(e) => handleLocationChange(location.id, e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                disabled={isSubmitting || isLoading}
              />
              <label htmlFor={`location-${location.id}`} className="ml-2 block text-sm text-gray-700">
                {location.name}, {location.country}
              </label>
            </div>
          ))}
        </div>

        {errors.locationIds && (
          <p className="mt-2 text-sm text-red-600">{errors.locationIds}</p>
        )}
      </div>

      {/* Description */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Mô tả chi tiết *</h3>

        <div>
          <label htmlFor="descriptionMd" className="block text-sm font-medium text-gray-700 mb-2">
            Nội dung (Markdown)
          </label>
          <textarea
            id="descriptionMd"
            rows={10}
            value={formData.descriptionMd}
            onChange={(e) => handleInputChange('descriptionMd', e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm ${
              errors.descriptionMd ? 'border-red-300' : 'border-gray-300'
            }`}
            disabled={isSubmitting || isLoading}
            placeholder="# Tiêu đề&#10;&#10;## Lịch trình&#10;&#10;**Ngày 1**: Mô tả hoạt động...&#10;&#10;- Điểm tham quan 1&#10;- Điểm tham quan 2"
          />
          <p className="mt-1 text-xs text-gray-500">
            Hỗ trợ Markdown: **bold**, *italic*, # heading, - list, etc.
          </p>
          {errors.descriptionMd && (
            <p className="mt-1 text-sm text-red-600">{errors.descriptionMd}</p>
          )}
        </div>
      </div>

      {/* Images */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Hình ảnh</h3>
          <button
            type="button"
            onClick={() => {
              // This would open image upload modal
              // For now, we'll add a placeholder
              const newImage: TourImage = {
                url: 'https://via.placeholder.com/800x600',
                alt: 'Placeholder image',
                width: 800,
                height: 600,
                orderIndex: formData.images?.length || 0,
              };
              addImage(newImage);
            }}
            className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            disabled={isSubmitting || isLoading}
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Thêm hình ảnh
          </button>
        </div>

        {formData.images && formData.images.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {formData.images.map((image, index) => (
              <div key={index} className="relative group border rounded-lg p-3">
                <div className="aspect-w-16 aspect-h-9 mb-2">
                  <img
                    src={image.url}
                    alt={image.alt}
                    className="w-full h-32 object-cover rounded"
                  />
                </div>

                <div className="space-y-2">
                  <input
                    type="text"
                    value={image.alt}
                    onChange={(e) => {
                      const newImages = [...(formData.images || [])];
                      newImages[index] = { ...newImages[index], alt: e.target.value };
                      handleInputChange('images', newImages);
                    }}
                    placeholder="Alt text"
                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
                    disabled={isSubmitting || isLoading}
                  />

                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-500">#{index + 1}</span>

                    <div className="flex space-x-1">
                      {index > 0 && (
                        <button
                          type="button"
                          onClick={() => moveImage(index, index - 1)}
                          className="text-xs px-2 py-1 bg-gray-100 rounded hover:bg-gray-200"
                          disabled={isSubmitting || isLoading}
                        >
                          ↑
                        </button>
                      )}

                      {index < (formData.images?.length || 0) - 1 && (
                        <button
                          type="button"
                          onClick={() => moveImage(index, index + 1)}
                          className="text-xs px-2 py-1 bg-gray-100 rounded hover:bg-gray-200"
                          disabled={isSubmitting || isLoading}
                        >
                          ↓
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
                        disabled={isSubmitting || isLoading}
                      >
                        <XMarkIcon className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p>Chưa có hình ảnh nào</p>
            <p className="text-sm">Nhấn "Thêm hình ảnh" để bắt đầu</p>
          </div>
        )}
      </div>

      {/* Submit Buttons */}
      <div className="flex justify-end space-x-3 pt-6">
        <button
          type="button"
          onClick={() => router.back()}
          disabled={isSubmitting || isLoading}
          className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
        >
          Hủy
        </button>

        <button
          type="submit"
          disabled={isSubmitting || isLoading}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
        >
          {isSubmitting ? 'Đang lưu...' : tour?.id ? 'Cập nhật' : 'Tạo mới'}
        </button>
      </div>
    </form>
  );
}