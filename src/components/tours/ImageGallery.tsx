'use client';

import { useState } from 'react';
import Image from 'next/image';
import { XMarkIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';

interface TourImage {
  id: string;
  url: string;
  alt: string;
  width: number;
  height: number;
  orderIndex: number;
}

interface ImageGalleryProps {
  images: TourImage[];
  title: string;
  className?: string;
}

export default function ImageGallery({ images, title, className = '' }: ImageGalleryProps) {
  const [selectedImage, setSelectedImage] = useState<number | null>(null);

  if (!images || images.length === 0) {
    return (
      <div className={`bg-gray-200 rounded-lg flex items-center justify-center h-64 ${className}`}>
        <div className="text-center text-gray-500">
          <svg className="mx-auto h-12 w-12 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p>Không có hình ảnh</p>
        </div>
      </div>
    );
  }

  const sortedImages = [...images].sort((a, b) => a.orderIndex - b.orderIndex);

  const openLightbox = (index: number) => {
    setSelectedImage(index);
    document.body.style.overflow = 'hidden';
  };

  const closeLightbox = () => {
    setSelectedImage(null);
    document.body.style.overflow = 'unset';
  };

  const goToPrevious = () => {
    if (selectedImage !== null) {
      setSelectedImage(selectedImage === 0 ? sortedImages.length - 1 : selectedImage - 1);
    }
  };

  const goToNext = () => {
    if (selectedImage !== null) {
      setSelectedImage(selectedImage === sortedImages.length - 1 ? 0 : selectedImage + 1);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      closeLightbox();
    } else if (e.key === 'ArrowLeft') {
      goToPrevious();
    } else if (e.key === 'ArrowRight') {
      goToNext();
    }
  };

  // Single image layout
  if (sortedImages.length === 1) {
    return (
      <div className={className}>
        <div
          className="relative h-64 md:h-96 bg-gray-200 rounded-lg overflow-hidden cursor-pointer group"
          onClick={() => openLightbox(0)}
        >
          <Image
            src={sortedImages[0].url}
            alt={sortedImages[0].alt}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-opacity duration-300" />
        </div>
        {renderLightbox()}
      </div>
    );
  }

  // Multiple images layout
  const mainImage = sortedImages[0];
  const thumbnailImages = sortedImages.slice(1, 5); // Show up to 4 thumbnails

  function renderLightbox() {
    if (selectedImage === null) return null;

    const currentImage = sortedImages[selectedImage];

    return (
      <div
        className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center"
        onClick={closeLightbox}
        onKeyDown={handleKeyDown}
        tabIndex={0}
      >
        {/* Close button */}
        <button
          onClick={closeLightbox}
          className="absolute top-4 right-4 text-white hover:text-gray-300 z-10"
          aria-label="Close gallery"
        >
          <XMarkIcon className="h-8 w-8" />
        </button>

        {/* Previous button */}
        {sortedImages.length > 1 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              goToPrevious();
            }}
            className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white hover:text-gray-300 z-10"
            aria-label="Previous image"
          >
            <ChevronLeftIcon className="h-8 w-8" />
          </button>
        )}

        {/* Next button */}
        {sortedImages.length > 1 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              goToNext();
            }}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 text-white hover:text-gray-300 z-10"
            aria-label="Next image"
          >
            <ChevronRightIcon className="h-8 w-8" />
          </button>
        )}

        {/* Image */}
        <div
          className="relative max-w-4xl max-h-[90vh] mx-4"
          onClick={(e) => e.stopPropagation()}
        >
          <Image
            src={currentImage.url}
            alt={currentImage.alt}
            width={currentImage.width}
            height={currentImage.height}
            className="max-w-full max-h-[90vh] object-contain"
            priority
          />

          {/* Image counter */}
          {sortedImages.length > 1 && (
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-50 text-white px-3 py-1 rounded-full text-sm">
              {selectedImage + 1} / {sortedImages.length}
            </div>
          )}
        </div>

        {/* Thumbnail strip */}
        {sortedImages.length > 1 && (
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2 bg-black bg-opacity-50 p-2 rounded-lg">
            {sortedImages.map((image, index) => (
              <button
                key={image.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImage(index);
                }}
                className={`relative w-12 h-12 rounded overflow-hidden ${
                  index === selectedImage ? 'ring-2 ring-white' : 'opacity-70 hover:opacity-100'
                }`}
              >
                <Image
                  src={image.url}
                  alt={image.alt}
                  fill
                  className="object-cover"
                  sizes="48px"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="grid grid-cols-4 gap-2 h-64 md:h-96">
        {/* Main image */}
        <div
          className="col-span-3 relative bg-gray-200 rounded-lg overflow-hidden cursor-pointer group"
          onClick={() => openLightbox(0)}
        >
          <Image
            src={mainImage.url}
            alt={mainImage.alt}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 768px) 75vw, (max-width: 1200px) 50vw, 33vw"
            priority
          />
          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-opacity duration-300" />
        </div>

        {/* Thumbnail grid */}
        <div className="col-span-1 grid grid-rows-2 gap-2">
          {thumbnailImages.slice(0, 2).map((image, index) => (
            <div
              key={image.id}
              className="relative bg-gray-200 rounded-lg overflow-hidden cursor-pointer group"
              onClick={() => openLightbox(index + 1)}
            >
              <Image
                src={image.url}
                alt={image.alt}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-300"
                sizes="(max-width: 768px) 25vw, (max-width: 1200px) 12vw, 8vw"
              />
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-opacity duration-300" />

              {/* Show remaining count on last thumbnail */}
              {index === 1 && sortedImages.length > 4 && (
                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                  <span className="text-white font-semibold text-sm">
                    +{sortedImages.length - 4}
                  </span>
                </div>
              )}
            </div>
          ))}

          {/* Fill empty slots if needed */}
          {thumbnailImages.length < 2 && (
            <div className="bg-gray-100 rounded-lg flex items-center justify-center">
              <span className="text-gray-400 text-xs text-center">
                Thêm hình ảnh
              </span>
            </div>
          )}
        </div>
      </div>

      {/* View all button */}
      {sortedImages.length > 1 && (
        <button
          onClick={() => openLightbox(0)}
          className="mt-4 text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center"
        >
          <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          Xem tất cả {sortedImages.length} hình ảnh
        </button>
      )}

      {renderLightbox()}
    </div>
  );
}

// Simple gallery for admin interfaces
export function SimpleImageGallery({ images, className = '' }: { images: TourImage[]; className?: string }) {
  if (!images || images.length === 0) {
    return (
      <div className={`text-gray-500 text-sm ${className}`}>
        No images
      </div>
    );
  }

  return (
    <div className={`flex space-x-2 ${className}`}>
      {images.slice(0, 3).map((image) => (
        <div key={image.id} className="relative w-12 h-12 bg-gray-200 rounded overflow-hidden">
          <Image
            src={image.url}
            alt={image.alt}
            fill
            className="object-cover"
            sizes="48px"
          />
        </div>
      ))}
      {images.length > 3 && (
        <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center">
          <span className="text-xs text-gray-500">+{images.length - 3}</span>
        </div>
      )}
    </div>
  );
}