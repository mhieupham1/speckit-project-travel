'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import AdminLayout from '@/components/admin/AdminLayout';
import { SimplePagination } from '@/components/ui/Pagination';
import { SimpleImageGallery } from '@/components/tours/ImageGallery';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  MagnifyingGlassIcon,
  AdjustmentsHorizontalIcon,
} from '@heroicons/react/24/outline';

interface TourImage {
  id: string;
  url: string;
  alt: string;
  width: number;
  height: number;
}

interface Location {
  id: string;
  name: string;
  country: string;
  slug: string;
}

interface TourStats {
  totalBookings: number;
  totalDepartures: number;
  upcomingDepartures: number;
  totalSeats: number;
  availableSeats: number;
}

interface Tour {
  id: string;
  slug: string;
  title: string;
  summary: string;
  basePrice: number;
  currency: string;
  durationDays: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  image: TourImage | null;
  locations: Location[];
  stats: TourStats;
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface ToursResponse {
  tours: Tour[];
  pagination: PaginationInfo;
}

export default function AdminToursPage() {
  const searchParams = useSearchParams();
  const [tours, setTours] = useState<Tour[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [deletingTourId, setDeletingTourId] = useState<string | null>(null);

  useEffect(() => {
    fetchTours();
  }, [searchParams]);

  const fetchTours = async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();

      // Add search params
      const search = searchParams.get('search');
      const status = searchParams.get('status');
      const page = searchParams.get('page');

      if (search) params.set('search', search);
      if (status && status !== 'all') params.set('status', status);
      if (page) params.set('page', page);

      const response = await fetch(`/api/admin/tours?${params.toString()}`);

      if (!response.ok) {
        throw new Error('Failed to fetch tours');
      }

      const data: ToursResponse = await response.json();
      setTours(data.tours);
      setPagination(data.pagination);
    } catch (error) {
      console.error('Error fetching tours:', error);
      setError('Không thể tải danh sách tours. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams);
    if (searchTerm) {
      params.set('search', searchTerm);
    } else {
      params.delete('search');
    }
    params.set('page', '1'); // Reset to first page
    window.history.replaceState({}, '', `?${params.toString()}`);
  };

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    const params = new URLSearchParams(searchParams);
    if (status !== 'all') {
      params.set('status', status);
    } else {
      params.delete('status');
    }
    params.set('page', '1'); // Reset to first page
    window.history.replaceState({}, '', `?${params.toString()}`);
  };

  const handleDeleteTour = async (tourId: string, tourTitle: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa tour "${tourTitle}"?\n\nTour sẽ bị xóa vĩnh viễn và không thể khôi phục.`)) {
      return;
    }

    setDeletingTourId(tourId);

    try {
      const response = await fetch(`/api/admin/tours/${tourId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to delete tour');
      }

      // Refresh tours list
      await fetchTours();

      // Show success message (you could use a toast library here)
      alert('Tour đã được xóa thành công!');
    } catch (error) {
      console.error('Error deleting tour:', error);
      alert(error instanceof Error ? error.message : 'Không thể xóa tour. Vui lòng thử lại.');
    } finally {
      setDeletingTourId(null);
    }
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
    }).format(price);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Quản lý Tours</h1>
            <p className="text-gray-600">Tổng cộng {pagination.total} tours</p>
          </div>
          <Link
            href="/admin/tours/new"
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            <PlusIcon className="h-5 w-5 mr-2" />
            Tạo Tour Mới
          </Link>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <form onSubmit={handleSearch} className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Tìm kiếm tour..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </form>

            {/* Status Filter */}
            <div className="flex items-center space-x-2">
              <AdjustmentsHorizontalIcon className="h-5 w-5 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => handleStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="active">Đang hoạt động</option>
                <option value="inactive">Tạm dừng</option>
              </select>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Tours Table */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {tours.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tour
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Giá / Thời gian
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Thống kê
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Trạng thái
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ngày tạo
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {tours.map((tour) => (
                    <tr key={tour.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-start space-x-4">
                          <div className="flex-shrink-0">
                            {tour.image ? (
                              <img
                                src={tour.image.url}
                                alt={tour.image.alt}
                                className="h-16 w-16 rounded-lg object-cover"
                              />
                            ) : (
                              <div className="h-16 w-16 rounded-lg bg-gray-200 flex items-center justify-center">
                                <span className="text-gray-400 text-xs">No image</span>
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-medium text-gray-900 truncate">
                              {tour.title}
                            </h3>
                            <p className="text-sm text-gray-500 truncate mt-1">
                              {tour.summary}
                            </p>
                            <div className="text-xs text-gray-400 mt-1">
                              {tour.locations.map(loc => loc.name).join(', ')}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {formatPrice(tour.basePrice, tour.currency)}
                        </div>
                        <div className="text-sm text-gray-500">
                          {tour.durationDays} ngày
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          <div>Bookings: {tour.stats.totalBookings}</div>
                          <div>Departures: {tour.stats.upcomingDepartures}/{tour.stats.totalDepartures}</div>
                          <div>Seats: {tour.stats.availableSeats}/{tour.stats.totalSeats}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          tour.isActive
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {tour.isActive ? 'Hoạt động' : 'Tạm dừng'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(tour.createdAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-2">
                          <Link
                            href={`/tours/${tour.slug}`}
                            target="_blank"
                            className="text-blue-600 hover:text-blue-900 p-1"
                            title="Xem tour"
                          >
                            <EyeIcon className="h-4 w-4" />
                          </Link>
                          <Link
                            href={`/admin/tours/${tour.id}`}
                            className="text-indigo-600 hover:text-indigo-900 p-1"
                            title="Chỉnh sửa"
                          >
                            <PencilIcon className="h-4 w-4" />
                          </Link>
                          <button
                            onClick={() => handleDeleteTour(tour.id, tour.title)}
                            disabled={deletingTourId === tour.id}
                            className="text-red-600 hover:text-red-900 p-1 disabled:opacity-50"
                            title="Xóa tour"
                          >
                            {deletingTourId === tour.id ? (
                              <div className="h-4 w-4 animate-spin rounded-full border-2 border-red-600 border-t-transparent"></div>
                            ) : (
                              <TrashIcon className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="text-gray-500 mb-4">
                <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchTerm || statusFilter !== 'all' ? 'Không tìm thấy tour nào' : 'Chưa có tour nào'}
              </h3>
              <p className="text-gray-500 mb-4">
                {searchTerm || statusFilter !== 'all'
                  ? 'Thử điều chỉnh bộ lọc của bạn.'
                  : 'Tạo tour đầu tiên để bắt đầu.'}
              </p>
              <Link
                href="/admin/tours/new"
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                <PlusIcon className="h-5 w-5 mr-2" />
                Tạo Tour Mới
              </Link>
            </div>
          )}
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex justify-center">
            <SimplePagination pagination={pagination} />
          </div>
        )}
      </div>
    </AdminLayout>
  );
}