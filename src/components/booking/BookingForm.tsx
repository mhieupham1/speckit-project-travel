'use client';

import { useState } from 'react';
import { XMarkIcon, CalendarIcon, UserGroupIcon, PhoneIcon, EnvelopeIcon } from '@heroicons/react/24/outline';
import { z } from 'zod';

interface Departure {
  id: string;
  departDate: string;
  seatsLeft: number;
  price: number;
}

interface Tour {
  id: string;
  title: string;
  currency: string;
  departures: Departure[];
}

interface BookingFormProps {
  tour: Tour;
  isOpen: boolean;
  onClose: () => void;
  selectedDepartureId?: string;
}

interface BookingFormData {
  departureId: string;
  fullName: string;
  email: string;
  phone: string;
  adults: number;
  children: number;
  notes: string;
}

const bookingSchema = z.object({
  departureId: z.string().min(1, 'Vui lòng chọn ngày khởi hành'),
  fullName: z.string().min(2, 'Họ tên phải có ít nhất 2 ký tự'),
  email: z.string().email('Email không hợp lệ'),
  phone: z.string().min(10, 'Số điện thoại phải có ít nhất 10 số'),
  adults: z.number().min(1, 'Phải có ít nhất 1 người lớn'),
  children: z.number().min(0, 'Số trẻ em không được âm'),
  notes: z.string().optional(),
});

export default function BookingForm({ tour, isOpen, onClose, selectedDepartureId }: BookingFormProps) {
  const [formData, setFormData] = useState<BookingFormData>({
    departureId: selectedDepartureId || '',
    fullName: '',
    email: '',
    phone: '',
    adults: 1,
    children: 0,
    notes: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  if (!isOpen) return null;

  const selectedDeparture = tour.departures.find(d => d.id === formData.departureId);
  const totalPassengers = formData.adults + formData.children;
  const totalPrice = selectedDeparture ? selectedDeparture.price * totalPassengers : 0;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: tour.currency,
      minimumFractionDigits: 0,
    }).format(price);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const handleInputChange = (field: keyof BookingFormData, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = () => {
    try {
      bookingSchema.parse({
        ...formData,
        adults: Number(formData.adults),
        children: Number(formData.children),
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

    // Additional validation
    if (selectedDeparture && totalPassengers > selectedDeparture.seatsLeft) {
      setErrors({ general: 'Số lượng hành khách vượt quá số chỗ còn lại' });
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tourId: tour.id,
          departureId: formData.departureId,
          fullName: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          adults: Number(formData.adults),
          children: Number(formData.children),
          notes: formData.notes,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setSubmitSuccess(true);
        // Reset form after successful submission
        setTimeout(() => {
          onClose();
          setSubmitSuccess(false);
          setFormData({
            departureId: '',
            fullName: '',
            email: '',
            phone: '',
            adults: 1,
            children: 0,
            notes: '',
          });
        }, 3000);
      } else {
        setErrors({ general: result.message || 'Có lỗi xảy ra khi đặt tour' });
      }
    } catch (error) {
      setErrors({ general: 'Không thể kết nối đến server. Vui lòng thử lại.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
      setErrors({});
      setSubmitSuccess(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-900">
            Đặt tour: {tour.title}
          </h3>
          <button
            onClick={handleClose}
            disabled={isSubmitting}
            className="text-gray-400 hover:text-gray-500 disabled:opacity-50"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Success Message */}
        {submitSuccess && (
          <div className="p-6 bg-green-50 border-b border-green-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-green-800">
                  Đặt tour thành công! Chúng tôi sẽ liên hệ với bạn sớm nhất.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* General Error */}
          {errors.general && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <p className="text-sm text-red-600">{errors.general}</p>
            </div>
          )}

          {/* Departure Selection */}
          <div>
            <label htmlFor="departure" className="block text-sm font-medium text-gray-700 mb-2">
              Chọn ngày khởi hành *
            </label>
            <select
              id="departure"
              value={formData.departureId}
              onChange={(e) => handleInputChange('departureId', e.target.value)}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.departureId ? 'border-red-300' : 'border-gray-300'
              }`}
              disabled={isSubmitting}
            >
              <option value="">-- Chọn ngày khởi hành --</option>
              {tour.departures.map((departure) => (
                <option key={departure.id} value={departure.id}>
                  {formatDate(departure.departDate)} - {formatPrice(departure.price)}
                  ({departure.seatsLeft} chỗ còn lại)
                </option>
              ))}
            </select>
            {errors.departureId && (
              <p className="mt-1 text-sm text-red-600">{errors.departureId}</p>
            )}
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-2">
                Họ và tên *
              </label>
              <input
                type="text"
                id="fullName"
                value={formData.fullName}
                onChange={(e) => handleInputChange('fullName', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.fullName ? 'border-red-300' : 'border-gray-300'
                }`}
                disabled={isSubmitting}
                placeholder="Nguyễn Văn A"
              />
              {errors.fullName && (
                <p className="mt-1 text-sm text-red-600">{errors.fullName}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email *
              </label>
              <input
                type="email"
                id="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.email ? 'border-red-300' : 'border-gray-300'
                }`}
                disabled={isSubmitting}
                placeholder="example@email.com"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
              Số điện thoại *
            </label>
            <input
              type="tel"
              id="phone"
              value={formData.phone}
              onChange={(e) => handleInputChange('phone', e.target.value)}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.phone ? 'border-red-300' : 'border-gray-300'
              }`}
              disabled={isSubmitting}
              placeholder="0123456789"
            />
            {errors.phone && (
              <p className="mt-1 text-sm text-red-600">{errors.phone}</p>
            )}
          </div>

          {/* Passenger Count */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="adults" className="block text-sm font-medium text-gray-700 mb-2">
                Người lớn *
              </label>
              <input
                type="number"
                id="adults"
                min="1"
                max="20"
                value={formData.adults}
                onChange={(e) => handleInputChange('adults', parseInt(e.target.value) || 1)}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.adults ? 'border-red-300' : 'border-gray-300'
                }`}
                disabled={isSubmitting}
              />
              {errors.adults && (
                <p className="mt-1 text-sm text-red-600">{errors.adults}</p>
              )}
            </div>

            <div>
              <label htmlFor="children" className="block text-sm font-medium text-gray-700 mb-2">
                Trẻ em
              </label>
              <input
                type="number"
                id="children"
                min="0"
                max="20"
                value={formData.children}
                onChange={(e) => handleInputChange('children', parseInt(e.target.value) || 0)}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.children ? 'border-red-300' : 'border-gray-300'
                }`}
                disabled={isSubmitting}
              />
              {errors.children && (
                <p className="mt-1 text-sm text-red-600">{errors.children}</p>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
              Ghi chú thêm
            </label>
            <textarea
              id="notes"
              rows={3}
              value={formData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={isSubmitting}
              placeholder="Yêu cầu đặc biệt, chế độ ăn..."
            />
          </div>

          {/* Booking Summary */}
          {selectedDeparture && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-3">Tóm tắt đặt tour</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Ngày khởi hành:</span>
                  <span>{formatDate(selectedDeparture.departDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Số hành khách:</span>
                  <span>{totalPassengers} người ({formData.adults} người lớn, {formData.children} trẻ em)</span>
                </div>
                <div className="flex justify-between">
                  <span>Giá mỗi người:</span>
                  <span>{formatPrice(selectedDeparture.price)}</span>
                </div>
                <hr className="my-2" />
                <div className="flex justify-between font-semibold text-lg">
                  <span>Tổng cộng:</span>
                  <span className="text-blue-600">{formatPrice(totalPrice)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Submit Buttons */}
          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting || submitSuccess}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50"
            >
              {isSubmitting ? 'Đang xử lý...' : submitSuccess ? 'Đã đặt tour' : 'Đặt tour ngay'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}