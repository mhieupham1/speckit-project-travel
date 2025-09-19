'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MagnifyingGlassIcon, AdjustmentsHorizontalIcon, XMarkIcon } from '@heroicons/react/24/outline';

interface Location {
  id: string;
  name: string;
  country: string;
  slug: string;
}

interface PriceRange {
  min: number;
  max: number;
}

interface FilterData {
  locations: Location[];
  priceRange: PriceRange;
}

interface TourFiltersProps {
  filterData: FilterData;
  className?: string;
}

interface FilterValues {
  search: string;
  location: string;
  minPrice: string;
  maxPrice: string;
  date: string;
}

export default function TourFilters({ filterData, className = '' }: TourFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Initialize filter values from URL params
  const [filters, setFilters] = useState<FilterValues>({
    search: searchParams.get('search') || '',
    location: searchParams.get('location') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    date: searchParams.get('date') || '',
  });

  // Update filters when URL changes
  useEffect(() => {
    setFilters({
      search: searchParams.get('search') || '',
      location: searchParams.get('location') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      date: searchParams.get('date') || '',
    });
  }, [searchParams]);

  const updateURL = (newFilters: FilterValues) => {
    const params = new URLSearchParams();

    // Only add non-empty values to URL
    Object.entries(newFilters).forEach(([key, value]) => {
      if (value && value.trim()) {
        params.set(key, value.trim());
      }
    });

    // Always reset to page 1 when filters change
    params.set('page', '1');

    router.push(`/tours?${params.toString()}`);
  };

  const handleFilterChange = (key: keyof FilterValues, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    updateURL(newFilters);
  };

  const clearFilters = () => {
    const emptyFilters: FilterValues = {
      search: '',
      location: '',
      minPrice: '',
      maxPrice: '',
      date: '',
    };
    setFilters(emptyFilters);
    updateURL(emptyFilters);
  };

  const hasActiveFilters = Object.values(filters).some(value => value && value.trim());

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN').format(price);
  };

  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  const FilterContent = () => (
    <div className="space-y-4">
      {/* Search */}
      <div>
        <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-2">
          Tìm kiếm
        </label>
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            id="search"
            placeholder="Tìm theo tên tour..."
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Location */}
      <div>
        <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-2">
          Điểm đến
        </label>
        <select
          id="location"
          value={filters.location}
          onChange={(e) => handleFilterChange('location', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="">Tất cả điểm đến</option>
          {filterData.locations.map((location) => (
            <option key={location.id} value={location.slug}>
              {location.name}, {location.country}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Khoảng giá ({formatPrice(filterData.priceRange.min)} - {formatPrice(filterData.priceRange.max)} VND)
        </label>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <input
              type="number"
              placeholder="Giá từ"
              value={filters.minPrice}
              onChange={(e) => handleFilterChange('minPrice', e.target.value)}
              min={filterData.priceRange.min}
              max={filterData.priceRange.max}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <input
              type="number"
              placeholder="Giá đến"
              value={filters.maxPrice}
              onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
              min={filterData.priceRange.min}
              max={filterData.priceRange.max}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Departure Date */}
      <div>
        <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-2">
          Ngày khởi hành
        </label>
        <input
          type="date"
          id="date"
          value={filters.date}
          onChange={(e) => handleFilterChange('date', e.target.value)}
          min={getMinDate()}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <button
          onClick={clearFilters}
          className="w-full flex items-center justify-center px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          <XMarkIcon className="h-4 w-4 mr-2" />
          Xóa bộ lọc
        </button>
      )}
    </div>
  );

  return (
    <div className={className}>
      {/* Mobile Filter Button */}
      <div className="lg:hidden mb-4">
        <button
          onClick={() => setShowMobileFilters(!showMobileFilters)}
          className="flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          <AdjustmentsHorizontalIcon className="h-4 w-4 mr-2" />
          Bộ lọc {hasActiveFilters && '(đã chọn)'}
        </button>
      </div>

      {/* Desktop Filters - Always Visible */}
      <div className="hidden lg:block bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Bộ lọc tìm kiếm</h3>
        <FilterContent />
      </div>

      {/* Mobile Filters - Collapsible */}
      {showMobileFilters && (
        <div className="lg:hidden bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Bộ lọc tìm kiếm</h3>
            <button
              onClick={() => setShowMobileFilters(false)}
              className="p-1 text-gray-400 hover:text-gray-500"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
          <FilterContent />
        </div>
      )}

      {/* Active Filters Display */}
      {hasActiveFilters && (
        <div className="bg-blue-50 rounded-lg p-3 mb-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-blue-900">
              Đang lọc: {Object.values(filters).filter(v => v && v.trim()).length} tiêu chí
            </span>
            <button
              onClick={clearFilters}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              Xóa tất cả
            </button>
          </div>

          <div className="mt-2 flex flex-wrap gap-2">
            {filters.search && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Từ khóa: "{filters.search}"
                <button
                  onClick={() => handleFilterChange('search', '')}
                  className="ml-1 text-blue-600 hover:text-blue-800"
                >
                  <XMarkIcon className="h-3 w-3" />
                </button>
              </span>
            )}

            {filters.location && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Điểm đến: {filterData.locations.find(l => l.slug === filters.location)?.name}
                <button
                  onClick={() => handleFilterChange('location', '')}
                  className="ml-1 text-blue-600 hover:text-blue-800"
                >
                  <XMarkIcon className="h-3 w-3" />
                </button>
              </span>
            )}

            {(filters.minPrice || filters.maxPrice) && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Giá: {filters.minPrice && formatPrice(parseInt(filters.minPrice))}
                {filters.minPrice && filters.maxPrice ? ' - ' : filters.minPrice ? '+ VND' : ''}
                {filters.maxPrice && formatPrice(parseInt(filters.maxPrice))}
                {filters.maxPrice && !filters.minPrice ? ' VND trở xuống' : filters.maxPrice ? ' VND' : ''}
                <button
                  onClick={() => {
                    handleFilterChange('minPrice', '');
                    handleFilterChange('maxPrice', '');
                  }}
                  className="ml-1 text-blue-600 hover:text-blue-800"
                >
                  <XMarkIcon className="h-3 w-3" />
                </button>
              </span>
            )}

            {filters.date && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Ngày: {new Date(filters.date).toLocaleDateString('vi-VN')}
                <button
                  onClick={() => handleFilterChange('date', '')}
                  className="ml-1 text-blue-600 hover:text-blue-800"
                >
                  <XMarkIcon className="h-3 w-3" />
                </button>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}