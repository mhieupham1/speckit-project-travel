'use client';

import Image from 'next/image';
import Link from 'next/link';
import { CalendarIcon, MapPinIcon, ClockIcon, UserGroupIcon } from '@heroicons/react/24/outline';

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

interface Departure {
  id: string;
  departDate: string;
  seatsLeft: number;
  price: number;
}

interface Tour {
  id: string;
  slug: string;
  title: string;
  summary: string;
  basePrice: number;
  currency: string;
  durationDays: number;
  image: TourImage | null;
  locations: Location[];
  nextDeparture: Departure | null;
}

interface TourCardProps {
  tour: Tour;
  className?: string;
}

export default function TourCard({ tour, className = '' }: TourCardProps) {
  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
    }).format(price);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const getLocationNames = (locations: Location[]) => {
    return locations.map(loc => loc.name).join(', ');
  };

  const getAvailabilityStatus = (seatsLeft: number) => {
    if (seatsLeft === 0) {
      return { text: 'Hết chỗ', color: 'text-red-600 bg-red-50' };
    } else if (seatsLeft <= 5) {
      return { text: `Còn ${seatsLeft} chỗ`, color: 'text-orange-600 bg-orange-50' };
    } else {
      return { text: 'Còn chỗ', color: 'text-green-600 bg-green-50' };
    }
  };

  const availability = tour.nextDeparture ? getAvailabilityStatus(tour.nextDeparture.seatsLeft) : null;

  return (
    <div className={`bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300 ${className}`}>
      {/* Image */}
      <div className="relative h-48 bg-gray-200">
        {tour.image ? (
          <Image
            src={tour.image.url}
            alt={tour.image.alt}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        ) : (
          <div className="flex items-center justify-center h-full bg-gray-100">
            <MapPinIcon className="h-12 w-12 text-gray-400" />
          </div>
        )}

        {/* Price Badge */}
        <div className="absolute top-3 right-3 bg-white rounded-full px-3 py-1 shadow-md">
          <span className="text-sm font-semibold text-gray-900">
            {formatPrice(tour.basePrice, tour.currency)}
          </span>
        </div>

        {/* Availability Badge */}
        {availability && (
          <div className={`absolute top-3 left-3 rounded-full px-2 py-1 text-xs font-medium ${availability.color}`}>
            {availability.text}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Title */}
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
          <Link href={`/tours/${tour.slug}`} className="hover:text-blue-600 transition-colors">
            {tour.title}
          </Link>
        </h3>

        {/* Summary */}
        <p className="text-gray-600 text-sm mb-3 line-clamp-2">
          {tour.summary}
        </p>

        {/* Tour Details */}
        <div className="space-y-2 mb-4">
          {/* Locations */}
          <div className="flex items-center text-sm text-gray-500">
            <MapPinIcon className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">{getLocationNames(tour.locations)}</span>
          </div>

          {/* Duration */}
          <div className="flex items-center text-sm text-gray-500">
            <ClockIcon className="h-4 w-4 mr-2 flex-shrink-0" />
            <span>{tour.durationDays} ngày</span>
          </div>

          {/* Next Departure */}
          {tour.nextDeparture && (
            <div className="flex items-center text-sm text-gray-500">
              <CalendarIcon className="h-4 w-4 mr-2 flex-shrink-0" />
              <span>Khởi hành: {formatDate(tour.nextDeparture.departDate)}</span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-between">
          <Link
            href={`/tours/${tour.slug}`}
            className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Xem chi tiết
          </Link>

          {tour.nextDeparture && (
            <div className="text-right">
              <div className="text-xs text-gray-500">Từ</div>
              <div className="text-lg font-bold text-blue-600">
                {formatPrice(tour.nextDeparture.price, tour.currency)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Loading skeleton component
export function TourCardSkeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`bg-white rounded-lg shadow-md overflow-hidden ${className}`}>
      {/* Image Skeleton */}
      <div className="h-48 bg-gray-200 animate-pulse" />

      {/* Content Skeleton */}
      <div className="p-4 space-y-3">
        {/* Title */}
        <div className="h-6 bg-gray-200 rounded animate-pulse" />

        {/* Summary */}
        <div className="space-y-2">
          <div className="h-4 bg-gray-200 rounded animate-pulse" />
          <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse" />
        </div>

        {/* Details */}
        <div className="space-y-2">
          <div className="h-4 bg-gray-200 rounded w-2/3 animate-pulse" />
          <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse" />
          <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse" />
        </div>

        {/* Button */}
        <div className="flex justify-between items-center">
          <div className="h-8 bg-gray-200 rounded w-24 animate-pulse" />
          <div className="h-6 bg-gray-200 rounded w-16 animate-pulse" />
        </div>
      </div>
    </div>
  );
}