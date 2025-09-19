import { Suspense } from 'react';
import { Metadata } from 'next';
import Layout from '@/components/layout/Layout';
import TourCard, { TourCardSkeleton } from '@/components/tours/TourCard';
import TourFilters from '@/components/tours/TourFilters';
import Pagination from '@/components/ui/Pagination';
import { MapPinIcon } from '@heroicons/react/24/outline';

interface SearchParams {
  search?: string;
  location?: string;
  minPrice?: string;
  maxPrice?: string;
  date?: string;
  page?: string;
  limit?: string;
}

interface Tour {
  id: string;
  slug: string;
  title: string;
  summary: string;
  basePrice: number;
  currency: string;
  durationDays: number;
  image: {
    id: string;
    url: string;
    alt: string;
    width: number;
    height: number;
  } | null;
  locations: Array<{
    id: string;
    name: string;
    country: string;
    slug: string;
  }>;
  nextDeparture: {
    id: string;
    departDate: string;
    seatsLeft: number;
    price: number;
  } | null;
}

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
  filters: {
    locations: Location[];
    priceRange: PriceRange;
  };
}

async function getTours(searchParams: SearchParams): Promise<ToursResponse> {
  const params = new URLSearchParams();

  // Add search params to URL
  Object.entries(searchParams).forEach(([key, value]) => {
    if (value && value.trim()) {
      params.set(key, value.trim());
    }
  });

  try {
    const response = await fetch(
      `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/tours?${params.toString()}`,
      {
        next: { revalidate: 300 }, // Revalidate every 5 minutes
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch tours');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching tours:', error);
    // Return empty state on error
    return {
      tours: [],
      pagination: {
        page: 1,
        limit: 12,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrev: false,
      },
      filters: {
        locations: [],
        priceRange: { min: 0, max: 0 },
      },
    };
  }
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const { search, location } = searchParams;

  let title = 'Tours Du Lịch - TravelGo';
  let description = 'Khám phá các tour du lịch tuyệt vời với TravelGo. Đặt tour ngay hôm nay!';

  if (search) {
    title = `Tìm kiếm "${search}" - Tours Du Lịch | TravelGo`;
    description = `Kết quả tìm kiếm cho "${search}". Khám phá các tour du lịch phù hợp với bạn.`;
  }

  if (location) {
    const locationName = location.charAt(0).toUpperCase() + location.slice(1);
    title = `Tours ${locationName} - Du Lịch ${locationName} | TravelGo`;
    description = `Khám phá các tour du lịch tại ${locationName} với TravelGo. Trải nghiệm tuyệt vời đang chờ bạn!`;
  }

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
    },
  };
}

interface ToursPageProps {
  searchParams: SearchParams;
}

// Loading component for tour grid
function ToursLoading() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <TourCardSkeleton key={i} />
      ))}
    </div>
  );
}

// Main tours content component
async function ToursContent({ searchParams }: { searchParams: SearchParams }) {
  const data = await getTours(searchParams);

  return (
    <>
      {/* Filters */}
      <div className="lg:col-span-1">
        <TourFilters filterData={data.filters} />
      </div>

      {/* Tours Grid */}
      <div className="lg:col-span-3">
        {/* Results Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {searchParams.search ? (
                <>Kết quả tìm kiếm: "{searchParams.search}"</>
              ) : searchParams.location ? (
                <>Tours {data.filters.locations.find(l => l.slug === searchParams.location)?.name || searchParams.location}</>
              ) : (
                'Tất Cả Tours'
              )}
            </h1>
            <p className="text-gray-600 mt-1">
              {data.pagination.total > 0 ? (
                <>Tìm thấy {data.pagination.total} tour</>
              ) : (
                'Không tìm thấy tour nào'
              )}
            </p>
          </div>

          {/* Sort Options */}
          <div className="hidden sm:block">
            <select
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              defaultValue="newest"
            >
              <option value="newest">Mới nhất</option>
              <option value="price-low">Giá thấp đến cao</option>
              <option value="price-high">Giá cao đến thấp</option>
              <option value="duration">Thời gian</option>
            </select>
          </div>
        </div>

        {/* Tours Grid or Empty State */}
        {data.tours.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {data.tours.map((tour) => (
                <TourCard key={tour.id} tour={tour} />
              ))}
            </div>

            {/* Pagination */}
            {data.pagination.totalPages > 1 && (
              <div className="border-t border-gray-200 pt-6">
                <Pagination pagination={data.pagination} />
              </div>
            )}
          </>
        ) : (
          <EmptyState searchParams={searchParams} />
        )}
      </div>
    </>
  );
}

// Empty state component
function EmptyState({ searchParams }: { searchParams: SearchParams }) {
  const hasFilters = Object.values(searchParams).some(value => value && value.trim());

  return (
    <div className="text-center py-12 lg:col-span-3">
      <div className="max-w-md mx-auto">
        <MapPinIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />

        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          {hasFilters ? 'Không tìm thấy tour phù hợp' : 'Chưa có tour nào'}
        </h3>

        <p className="text-gray-600 mb-6">
          {hasFilters ? (
            'Thử điều chỉnh bộ lọc của bạn hoặc tìm kiếm với từ khóa khác.'
          ) : (
            'Hiện tại chưa có tour nào được hiển thị. Vui lòng quay lại sau!'
          )}
        </p>

        {hasFilters ? (
          <a
            href="/tours"
            className="inline-flex items-center px-4 py-2 border border-blue-600 text-blue-600 rounded-md hover:bg-blue-600 hover:text-white transition-colors"
          >
            Xem tất cả tours
          </a>
        ) : (
          <a
            href="/admin"
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Đến trang quản trị
          </a>
        )}
      </div>
    </div>
  );
}

export default function ToursPage({ searchParams }: ToursPageProps) {
  return (
    <Layout>
      <div className="bg-gray-50 min-h-screen">
        {/* Header */}
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <nav className="flex items-center space-x-2 text-sm text-gray-500">
              <a href="/" className="hover:text-gray-700">Trang chủ</a>
              <span>/</span>
              <span className="text-gray-900">Tours</span>
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <Suspense fallback={
              <>
                <div className="lg:col-span-1">
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                    <div className="animate-pulse space-y-4">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-8 bg-gray-200 rounded"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                      <div className="h-8 bg-gray-200 rounded"></div>
                    </div>
                  </div>
                </div>
                <div className="lg:col-span-3">
                  <ToursLoading />
                </div>
              </>
            }>
              <ToursContent searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </div>
    </Layout>
  );
}