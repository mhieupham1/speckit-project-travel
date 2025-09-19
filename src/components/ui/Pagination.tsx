'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface PaginationProps {
  pagination: PaginationInfo;
  className?: string;
  showInfo?: boolean;
}

export default function Pagination({
  pagination,
  className = '',
  showInfo = true
}: PaginationProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const createPageURL = (pageNumber: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', pageNumber.toString());
    return `?${params.toString()}`;
  };

  const goToPage = (pageNumber: number) => {
    if (pageNumber >= 1 && pageNumber <= pagination.totalPages) {
      router.push(createPageURL(pageNumber));
    }
  };

  // Generate page numbers to display
  const getPageNumbers = () => {
    const { page, totalPages } = pagination;
    const delta = 2; // Number of pages to show on each side of current page
    const pages: (number | string)[] = [];

    // Always show first page
    if (totalPages > 0) {
      pages.push(1);
    }

    // Add ellipsis after first page if needed
    if (page > delta + 2) {
      pages.push('...');
    }

    // Add pages around current page
    const start = Math.max(2, page - delta);
    const end = Math.min(totalPages - 1, page + delta);

    for (let i = start; i <= end; i++) {
      if (!pages.includes(i)) {
        pages.push(i);
      }
    }

    // Add ellipsis before last page if needed
    if (page < totalPages - delta - 1) {
      if (!pages.includes('...')) {
        pages.push('...');
      }
    }

    // Always show last page if there's more than one page
    if (totalPages > 1 && !pages.includes(totalPages)) {
      pages.push(totalPages);
    }

    return pages;
  };

  const pageNumbers = getPageNumbers();

  // Don't render if there's only one page or no data
  if (pagination.totalPages <= 1) {
    return null;
  }

  const startItem = (pagination.page - 1) * pagination.limit + 1;
  const endItem = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className={`flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0 ${className}`}>
      {/* Info */}
      {showInfo && (
        <div className="text-sm text-gray-700">
          Hiển thị{' '}
          <span className="font-medium">{startItem}</span>
          {' '}-{' '}
          <span className="font-medium">{endItem}</span>
          {' '}trong{' '}
          <span className="font-medium">{pagination.total}</span>
          {' '}kết quả
        </div>
      )}

      {/* Pagination Controls */}
      <nav className="flex items-center space-x-1" aria-label="Pagination">
        {/* Previous Button */}
        <button
          onClick={() => goToPage(pagination.page - 1)}
          disabled={!pagination.hasPrev}
          className={`relative inline-flex items-center px-2 py-2 text-sm font-medium rounded-md ${
            pagination.hasPrev
              ? 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'
              : 'text-gray-300 bg-gray-100 border border-gray-200 cursor-not-allowed'
          }`}
          aria-label="Previous page"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          <span className="ml-1 hidden sm:inline">Trước</span>
        </button>

        {/* Page Numbers */}
        <div className="flex items-center space-x-1">
          {pageNumbers.map((pageNum, index) => {
            if (pageNum === '...') {
              return (
                <span
                  key={`ellipsis-${index}`}
                  className="relative inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700"
                >
                  ...
                </span>
              );
            }

            const isCurrentPage = pageNum === pagination.page;

            return (
              <button
                key={pageNum}
                onClick={() => goToPage(pageNum as number)}
                className={`relative inline-flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                  isCurrentPage
                    ? 'bg-blue-600 text-white border border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'
                    : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'
                }`}
                aria-label={`Go to page ${pageNum}`}
                aria-current={isCurrentPage ? 'page' : undefined}
              >
                {pageNum}
              </button>
            );
          })}
        </div>

        {/* Next Button */}
        <button
          onClick={() => goToPage(pagination.page + 1)}
          disabled={!pagination.hasNext}
          className={`relative inline-flex items-center px-2 py-2 text-sm font-medium rounded-md ${
            pagination.hasNext
              ? 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'
              : 'text-gray-300 bg-gray-100 border border-gray-200 cursor-not-allowed'
          }`}
          aria-label="Next page"
        >
          <span className="mr-1 hidden sm:inline">Sau</span>
          <ChevronRightIcon className="h-4 w-4" />
        </button>
      </nav>

      {/* Mobile Page Info */}
      <div className="sm:hidden text-sm text-gray-500">
        Trang {pagination.page} / {pagination.totalPages}
      </div>
    </div>
  );
}

// Simple pagination for admin interfaces
export function SimplePagination({
  pagination,
  className = ''
}: PaginationProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const createPageURL = (pageNumber: number) => {
    const params = new URLSearchParams(searchParams);
    params.set('page', pageNumber.toString());
    return `?${params.toString()}`;
  };

  const goToPage = (pageNumber: number) => {
    if (pageNumber >= 1 && pageNumber <= pagination.totalPages) {
      router.push(createPageURL(pageNumber));
    }
  };

  if (pagination.totalPages <= 1) {
    return null;
  }

  return (
    <div className={`flex justify-between items-center ${className}`}>
      <div className="text-sm text-gray-700">
        Page {pagination.page} of {pagination.totalPages}
        {' '}({pagination.total} total)
      </div>

      <div className="flex space-x-2">
        <button
          onClick={() => goToPage(pagination.page - 1)}
          disabled={!pagination.hasPrev}
          className={`px-3 py-1 rounded text-sm ${
            pagination.hasPrev
              ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
        >
          Previous
        </button>

        <button
          onClick={() => goToPage(pagination.page + 1)}
          disabled={!pagination.hasNext}
          className={`px-3 py-1 rounded text-sm ${
            pagination.hasNext
              ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
        >
          Next
        </button>
      </div>
    </div>
  );
}