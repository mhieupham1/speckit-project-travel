'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { notFound } from 'next/navigation';
import AdminLayout from '@/components/admin/AdminLayout';
import TourForm from '@/components/admin/TourForm';
import { AdminPageLoader, AdminPageError } from '@/components/admin/AdminLayout';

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

interface TourEditPageProps {
  params: { id: string };
}

export default function TourEditPage({ params }: TourEditPageProps) {
  const router = useRouter();
  const { id } = params;
  const isNewTour = id === 'new';

  const [tour, setTour] = useState<Tour | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    setLoading(true);
    setError('');

    try {
      // Load locations (always needed)
      const locationsResponse = await fetch('/api/admin/locations');
      if (!locationsResponse.ok) {
        throw new Error('Failed to load locations');
      }
      const locationsData = await locationsResponse.json();
      setLocations(locationsData.locations || []);

      // Load tour data if editing existing tour
      if (!isNewTour) {
        const tourResponse = await fetch(`/api/admin/tours/${id}`);
        if (!tourResponse.ok) {
          if (tourResponse.status === 404) {
            notFound();
          }
          throw new Error('Failed to load tour');
        }
        const tourData = await tourResponse.json();

        // Transform tour data to match form structure
        setTour({
          id: tourData.id,
          title: tourData.title,
          summary: tourData.summary,
          descriptionMd: tourData.descriptionMd,
          basePrice: tourData.basePrice,
          currency: tourData.currency,
          durationDays: tourData.durationDays,
          isActive: tourData.isActive,
          locationIds: tourData.locations.map((loc: any) => loc.id),
          images: tourData.images || [],
        });
      } else {
        // Set default values for new tour
        setTour({
          title: '',
          summary: '',
          descriptionMd: '',
          basePrice: 0,
          currency: 'VND',
          durationDays: 1,
          isActive: true,
          locationIds: [],
          images: [],
        });
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setError(error instanceof Error ? error.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (tourData: Tour) => {
    setSubmitting(true);

    try {
      const url = isNewTour ? '/api/admin/tours' : `/api/admin/tours/${id}`;
      const method = isNewTour ? 'POST' : 'PUT';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(tourData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Failed to save tour');
      }

      // Show success message (you could use a toast library here)
      alert(isNewTour ? 'Tour đã được tạo thành công!' : 'Tour đã được cập nhật thành công!');

      // Redirect to tours list
      router.push('/admin/tours');
    } catch (error) {
      console.error('Error saving tour:', error);
      alert(error instanceof Error ? error.message : 'Không thể lưu tour. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <AdminPageLoader />
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout>
        <AdminPageError
          error={error}
          retry={loadData}
        />
      </AdminLayout>
    );
  }

  if (!tour) {
    return (
      <AdminLayout>
        <AdminPageError
          error="Tour data not found"
          retry={loadData}
        />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {isNewTour ? 'Tạo Tour Mới' : 'Chỉnh Sửa Tour'}
            </h1>
            <p className="text-gray-600">
              {isNewTour
                ? 'Tạo một tour du lịch mới với thông tin chi tiết'
                : `Chỉnh sửa thông tin tour: ${tour.title}`
              }
            </p>
          </div>

          <div className="flex space-x-3">
            <button
              onClick={() => router.back()}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              Hủy
            </button>
          </div>
        </div>

        {/* Tour Form */}
        <TourForm
          tour={tour}
          locations={locations}
          onSubmit={handleSubmit}
          isLoading={submitting}
        />
      </div>
    </AdminLayout>
  );
}

// Handle not found case for invalid tour IDs
export function generateStaticParams() {
  return [
    { id: 'new' }
  ];
}