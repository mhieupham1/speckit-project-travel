import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { logger, logHelpers } from '@/lib/logger';

const prisma = new PrismaClient();

interface RouteParams {
  params: {
    slug: string;
  };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const startTime = Date.now();
  const { slug } = params;

  try {
    // Validate slug parameter
    if (!slug || typeof slug !== 'string') {
      logHelpers.apiResponse('GET', `/api/tours/${slug}`, 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Invalid slug parameter',
          message: 'Tour slug is required and must be a valid string',
        },
        { status: 400 }
      );
    }

    // Find tour by slug with all related data
    const tour = await prisma.tour.findFirst({
      where: {
        slug,
        isActive: true, // Only return active tours
      },
      include: {
        locations: {
          include: {
            location: true,
          },
          orderBy: {
            location: {
              name: 'asc',
            },
          },
        },
        images: {
          orderBy: { orderIndex: 'asc' },
        },
        departures: {
          where: {
            departDate: { gte: new Date() }, // Only future departures
          },
          orderBy: { departDate: 'asc' },
        },
      },
    });

    // Return 404 if tour not found or inactive
    if (!tour) {
      logHelpers.apiResponse('GET', `/api/tours/${slug}`, 404, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Tour not found',
          message: `Tour with slug '${slug}' not found or is not active`,
        },
        { status: 404 }
      );
    }

    // Transform tour data to match API contract
    const transformedTour = {
      id: tour.id,
      slug: tour.slug,
      title: tour.title,
      summary: tour.summary,
      descriptionMd: tour.descriptionMd,
      basePrice: Number(tour.basePrice),
      currency: tour.currency,
      durationDays: tour.durationDays,

      // Transform images
      images: tour.images.map(image => ({
        id: image.id,
        url: image.url,
        alt: image.alt,
        width: image.width,
        height: image.height,
        orderIndex: image.orderIndex,
      })),

      // Transform locations
      locations: tour.locations.map(tl => ({
        id: tl.location.id,
        name: tl.location.name,
        country: tl.location.country,
        slug: tl.location.slug,
      })),

      // Transform departures with calculated prices
      departures: tour.departures.map(departure => ({
        id: departure.id,
        tourId: departure.tourId,
        departDate: departure.departDate.toISOString().split('T')[0],
        seatsTotal: departure.seatsTotal,
        seatsLeft: departure.seatsLeft,
        priceOverride: departure.priceOverride ? Number(departure.priceOverride) : null,
        price: departure.priceOverride ? Number(departure.priceOverride) : Number(tour.basePrice),
      })),
    };

    const duration = Date.now() - startTime;
    logHelpers.apiResponse('GET', `/api/tours/${slug}`, 200, duration);
    logHelpers.performance('tour_detail_response_time', duration);

    // Set cache headers for ISR (Incremental Static Regeneration)
    return NextResponse.json(transformedTour, {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200', // 1 hour cache, 2 hours stale
      },
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    logHelpers.error(error as Error, {
      endpoint: `/api/tours/${slug}`,
      method: 'GET',
      slug,
    });
    logHelpers.apiResponse('GET', `/api/tours/${slug}`, 500, duration);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to fetch tour details',
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}