import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';
import Layout from '@/components/layout/Layout';
import ImageGallery from '@/components/tours/ImageGallery';
import BookingWidget from '@/components/tours/BookingWidget';
import {
  MapPinIcon,
  ClockIcon,
  CalendarIcon,
  CurrencyDollarIcon,
  UserGroupIcon,
  CheckIcon
} from '@heroicons/react/24/outline';

interface TourImage {
  id: string;
  url: string;
  alt: string;
  width: number;
  height: number;
  orderIndex: number;
}

interface Location {
  id: string;
  name: string;
  country: string;
  slug: string;
}

interface Departure {
  id: string;
  tourId: string;
  departDate: string;
  seatsTotal: number;
  seatsLeft: number;
  priceOverride: number | null;
  price: number;
}

interface TourDetail {
  id: string;
  slug: string;
  title: string;
  summary: string;
  descriptionMd: string;
  basePrice: number;
  currency: string;
  durationDays: number;
  images: TourImage[];
  locations: Location[];
  departures: Departure[];
}

async function getTourBySlug(slug: string): Promise<TourDetail | null> {
  try {
    const response = await fetch(
      `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/tours/${slug}`,
      {
        next: { revalidate: 3600 }, // ISR: Revalidate every hour
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error('Failed to fetch tour');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching tour:', error);
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const tour = await getTourBySlug(params.slug);

  if (!tour) {
    return {
      title: 'Tour Không Tìm Thấy - TravelGo',
      description: 'Tour bạn tìm kiếm không tồn tại hoặc đã bị xóa.',
    };
  }

  const locationNames = tour.locations.map(loc => loc.name).join(', ');

  return {
    title: `${tour.title} - TravelGo`,
    description: tour.summary,
    keywords: `tour du lịch, ${locationNames}, ${tour.durationDays} ngày, ${tour.title}`,
    openGraph: {
      title: tour.title,
      description: tour.summary,
      type: 'website',
      images: tour.images.length > 0 ? [
        {
          url: tour.images[0].url,
          width: tour.images[0].width,
          height: tour.images[0].height,
          alt: tour.images[0].alt,
        }
      ] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: tour.title,
      description: tour.summary,
      images: tour.images.length > 0 ? [tour.images[0].url] : [],
    },
  };
}

interface TourDetailPageProps {
  params: { slug: string };
}

// Helper function to format price
function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
  }).format(price);
}

// Helper function to format date
function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

// Helper function to render markdown content (simplified)
function renderMarkdown(markdown: string) {
  // Basic markdown parsing - in production, use a proper markdown library
  return markdown
    .split('\n')
    .map((line, index) => {
      if (line.startsWith('# ')) {
        return <h1 key={index} className="text-2xl font-bold mb-4 mt-6">{line.slice(2)}</h1>;
      }
      if (line.startsWith('## ')) {
        return <h2 key={index} className="text-xl font-semibold mb-3 mt-5">{line.slice(3)}</h2>;
      }
      if (line.startsWith('### ')) {
        return <h3 key={index} className="text-lg font-medium mb-2 mt-4">{line.slice(4)}</h3>;
      }
      if (line.startsWith('- ')) {
        return (
          <li key={index} className="flex items-start mb-2">
            <CheckIcon className="h-5 w-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
            <span>{line.slice(2)}</span>
          </li>
        );
      }
      if (line.trim() === '') {
        return <br key={index} />;
      }

      // Handle bold text **text**
      const boldText = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

      return (
        <p key={index} className="mb-3" dangerouslySetInnerHTML={{ __html: boldText }} />
      );
    });
}


export default async function TourDetailPage({ params }: TourDetailPageProps) {
  const tour = await getTourBySlug(params.slug);

  if (!tour) {
    notFound();
  }

  return (
    <Layout>
      <div className="bg-gray-50 min-h-screen">
        {/* Breadcrumb */}
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <nav className="flex items-center space-x-2 text-sm text-gray-500">
              <Link href="/" className="hover:text-gray-700">Trang chủ</Link>
              <span>/</span>
              <Link href="/tours" className="hover:text-gray-700">Tours</Link>
              <span>/</span>
              <span className="text-gray-900 truncate">{tour.title}</span>
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Tour Details */}
            <div className="lg:col-span-2 space-y-8">
              {/* Tour Header */}
              <div>
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                  {tour.title}
                </h1>
                <p className="text-xl text-gray-600 mb-6">
                  {tour.summary}
                </p>

                {/* Tour Meta */}
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center">
                    <ClockIcon className="h-4 w-4 mr-1" />
                    <span>{tour.durationDays} ngày</span>
                  </div>
                  <div className="flex items-center">
                    <MapPinIcon className="h-4 w-4 mr-1" />
                    <span>{tour.locations.map(loc => `${loc.name}, ${loc.country}`).join(' • ')}</span>
                  </div>
                  <div className="flex items-center">
                    <CurrencyDollarIcon className="h-4 w-4 mr-1" />
                    <span>Từ {formatPrice(tour.basePrice, tour.currency)}</span>
                  </div>
                </div>
              </div>

              {/* Image Gallery */}
              <div>
                <ImageGallery images={tour.images} title={tour.title} />
              </div>

              {/* Tour Description */}
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-2xl font-bold mb-6">Chi Tiết Hành Trình</h2>
                <div className="prose prose-lg max-w-none">
                  {renderMarkdown(tour.descriptionMd)}
                </div>
              </div>

              {/* Departure Schedule */}
              {tour.departures.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-2xl font-bold mb-6">Lịch Khởi Hành</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-3 font-medium text-gray-900">Ngày khởi hành</th>
                          <th className="text-left py-3 font-medium text-gray-900">Giá tour</th>
                          <th className="text-left py-3 font-medium text-gray-900">Chỗ còn lại</th>
                          <th className="text-left py-3 font-medium text-gray-900">Trạng thái</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tour.departures.map((departure) => (
                          <tr key={departure.id} className="border-b border-gray-100">
                            <td className="py-4 text-gray-900">
                              {formatDate(departure.departDate)}
                            </td>
                            <td className="py-4 text-gray-900 font-medium">
                              {formatPrice(departure.price, tour.currency)}
                            </td>
                            <td className="py-4 text-gray-600">
                              {departure.seatsLeft}/{departure.seatsTotal}
                            </td>
                            <td className="py-4">
                              {departure.seatsLeft > 0 ? (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  Còn chỗ
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                  Hết chỗ
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column - Booking Widget */}
            <div className="lg:col-span-1">
              <Suspense fallback={
                <div className="bg-white rounded-lg shadow-lg p-6">
                  <div className="animate-pulse space-y-4">
                    <div className="h-8 bg-gray-200 rounded w-3/4 mx-auto"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2 mx-auto"></div>
                    <div className="space-y-2">
                      <div className="h-4 bg-gray-200 rounded"></div>
                      <div className="h-4 bg-gray-200 rounded"></div>
                      <div className="h-4 bg-gray-200 rounded"></div>
                    </div>
                    <div className="h-12 bg-gray-200 rounded"></div>
                  </div>
                </div>
              }>
                <BookingWidget tour={tour} />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}