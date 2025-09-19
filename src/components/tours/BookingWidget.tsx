'use client';

import { useState } from 'react';
import BookingForm from '@/components/booking/BookingForm';
import {
  MapPinIcon,
  ClockIcon,
  CalendarIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline';

interface Departure {
  id: string;
  tourId: string;
  departDate: string;
  seatsTotal: number;
  seatsLeft: number;
  priceOverride: number | null;
  price: number;
}

interface Location {
  id: string;
  name: string;
  country: string;
  slug: string;
}

interface Tour {
  id: string;
  title: string;
  basePrice: number;
  currency: string;
  durationDays: number;
  locations: Location[];
  departures: Departure[];
}

interface BookingWidgetProps {
  tour: Tour;
}

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
  }).format(price);
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export default function BookingWidget({ tour }: BookingWidgetProps) {
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [selectedDepartureId, setSelectedDepartureId] = useState<string>('');

  const availableDepartures = tour.departures.filter(d => d.seatsLeft > 0);
  const nextDeparture = availableDepartures[0];

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 sticky top-6">
      <div className="text-center mb-6">
        <div className="text-3xl font-bold text-blue-600 mb-2">
          {formatPrice(tour.basePrice, tour.currency)}
        </div>
        <p className="text-gray-600">/ người</p>
      </div>

      {/* Tour Details */}
      <div className="space-y-4 mb-6">
        <div className="flex items-center text-gray-600">
          <ClockIcon className="h-5 w-5 mr-3" />
          <span>{tour.durationDays} ngày</span>
        </div>

        <div className="flex items-center text-gray-600">
          <MapPinIcon className="h-5 w-5 mr-3" />
          <span>{tour.locations.map(loc => loc.name).join(', ')}</span>
        </div>

        {nextDeparture && (
          <div className="flex items-center text-gray-600">
            <CalendarIcon className="h-5 w-5 mr-3" />
            <span>Khởi hành: {formatDate(nextDeparture.departDate)}</span>
          </div>
        )}

        {nextDeparture && (
          <div className="flex items-center text-gray-600">
            <UserGroupIcon className="h-5 w-5 mr-3" />
            <span>Còn {nextDeparture.seatsLeft} chỗ</span>
          </div>
        )}
      </div>

      {/* Booking Button */}
      {availableDepartures.length > 0 ? (
        <button
          onClick={() => setShowBookingForm(true)}
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Đặt Tour Ngay
        </button>
      ) : (
        <div className="text-center text-red-600 font-medium">
          Tạm hết chỗ
        </div>
      )}

      {/* Contact Info */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        <p className="text-sm text-gray-600 mb-2">Cần hỗ trợ?</p>
        <div className="space-y-1 text-sm">
          <p className="font-medium">📞 +84 (0) 123 456 789</p>
          <p className="font-medium">📧 booking@travelgo.com</p>
        </div>
      </div>

      {/* Booking Form Modal */}
      {showBookingForm && (
        <BookingForm
          tour={{
            id: tour.id,
            title: tour.title,
            currency: tour.currency,
            departures: tour.departures,
          }}
          isOpen={showBookingForm}
          onClose={() => setShowBookingForm(false)}
          selectedDepartureId={selectedDepartureId}
        />
      )}
    </div>
  );
}