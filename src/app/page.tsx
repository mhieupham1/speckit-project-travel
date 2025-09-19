import Link from 'next/link';
import Image from 'next/image';
import Layout from '@/components/layout/Layout';
import TourCard from '@/components/tours/TourCard';
import { MapPinIcon, CalendarIcon, StarIcon } from '@heroicons/react/24/outline';

interface FeaturedTour {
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

async function getFeaturedTours(): Promise<FeaturedTour[]> {
  try {
    const response = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/tours?limit=6`, {
      next: { revalidate: 3600 }, // Revalidate every hour
    });

    if (!response.ok) {
      throw new Error('Failed to fetch tours');
    }

    const data = await response.json();
    return data.tours || [];
  } catch (error) {
    console.error('Error fetching featured tours:', error);
    return [];
  }
}

export default async function HomePage() {
  const featuredTours = await getFeaturedTours();

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-r from-blue-600 to-blue-800 text-white">
        <div className="absolute inset-0 bg-black bg-opacity-20"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Khám Phá Thế Giới
              <span className="block text-yellow-300">Cùng TravelGo</span>
            </h1>
            <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto opacity-90">
              Trải nghiệm những chuyến du lịch tuyệt vời với các tour được tuyển chọn kỹ càng.
              Tạo nên những kỷ niệm không thể quên!
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/tours"
                className="bg-yellow-500 text-gray-900 px-8 py-3 rounded-lg text-lg font-semibold hover:bg-yellow-400 transition-colors"
              >
                Xem Tất Cả Tours
              </Link>
              <Link
                href="/about"
                className="border-2 border-white text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-white hover:text-blue-600 transition-colors"
              >
                Tìm Hiểu Thêm
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Tại Sao Chọn TravelGo?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Chúng tôi cam kết mang đến cho bạn những trải nghiệm du lịch tốt nhất
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="bg-blue-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <MapPinIcon className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Điểm Đến Đa Dạng</h3>
              <p className="text-gray-600">
                Khám phá hàng trăm điểm đến hấp dẫn trên khắp thế giới với các gói tour được thiết kế chuyên nghiệp.
              </p>
            </div>

            <div className="text-center">
              <div className="bg-green-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <StarIcon className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Chất Lượng 5 Sao</h3>
              <p className="text-gray-600">
                Dịch vụ được đánh giá cao bởi hàng nghìn khách hàng với đội ngũ hướng dẫn viên chuyên nghiệp.
              </p>
            </div>

            <div className="text-center">
              <div className="bg-yellow-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <CalendarIcon className="h-8 w-8 text-yellow-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Đặt Tour Dễ Dàng</h3>
              <p className="text-gray-600">
                Hệ thống đặt tour trực tuyến đơn giản, nhanh chóng với nhiều lựa chọn ngày khởi hành.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Tours Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Tours Nổi Bật
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Những tour du lịch được yêu thích nhất với trải nghiệm tuyệt vời
            </p>
          </div>

          {featuredTours.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {featuredTours.map((tour) => (
                <TourCard key={tour.id} tour={tour} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="bg-white rounded-lg shadow-md p-8 max-w-md mx-auto">
                <MapPinIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Chưa Có Tours</h3>
                <p className="text-gray-600 mb-4">
                  Hiện tại chưa có tour nào được hiển thị. Vui lòng quay lại sau!
                </p>
                <Link
                  href="/admin"
                  className="text-blue-600 hover:text-blue-800 font-medium"
                >
                  Đến trang quản trị →
                </Link>
              </div>
            </div>
          )}

          <div className="text-center">
            <Link
              href="/tours"
              className="inline-flex items-center px-6 py-3 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-600 hover:text-white transition-colors"
            >
              Xem Tất Cả Tours
              <svg className="ml-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-blue-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">
            Sẵn Sàng Cho Chuyến Phiêu Lưu Tiếp Theo?
          </h2>
          <p className="text-xl mb-8 max-w-2xl mx-auto opacity-90">
            Hãy để TravelGo đồng hành cùng bạn trong những chuyến du lịch tuyệt vời.
            Đặt tour ngay hôm nay!
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/tours"
              className="bg-yellow-500 text-gray-900 px-8 py-3 rounded-lg text-lg font-semibold hover:bg-yellow-400 transition-colors"
            >
              Khám Phá Tours
            </Link>
            <Link
              href="/contact"
              className="border-2 border-white text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-white hover:text-blue-600 transition-colors"
            >
              Liên Hệ Tư Vấn
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
}