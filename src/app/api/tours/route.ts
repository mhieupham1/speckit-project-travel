import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { tourQuerySchema, formatZodError } from '@/lib/validations';
import { logger, logHelpers } from '@/lib/logger';
import { z } from 'zod';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Parse and validate query parameters
    const searchParams = request.nextUrl.searchParams;
    const queryParams = {
      search: searchParams.get('search') || undefined,
      location: searchParams.get('location') || undefined,
      minPrice: searchParams.get('minPrice') || undefined,
      maxPrice: searchParams.get('maxPrice') || undefined,
      date: searchParams.get('date') || undefined,
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '12',
    };

    // Validate query parameters
    const validationResult = tourQuerySchema.safeParse(queryParams);
    if (!validationResult.success) {
      logHelpers.apiResponse('GET', '/api/tours', 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Validation failed',
          issues: formatZodError(validationResult.error),
        },
        { status: 400 }
      );
    }

    const { search, location, minPrice, maxPrice, date, page, limit } = validationResult.data;
    const skip = (page - 1) * limit;

    // Build where clause for filtering
    const whereClause: any = {
      isActive: true, // Only show active tours
    };

    // Search filter (title and summary)
    if (search) {
      whereClause.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { summary: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Location filter
    if (location) {
      whereClause.locations = {
        some: {
          location: {
            slug: location,
          },
        },
      };
    }

    // Price filter
    if (minPrice !== undefined || maxPrice !== undefined) {
      whereClause.basePrice = {};
      if (minPrice !== undefined) {
        whereClause.basePrice.gte = minPrice;
      }
      if (maxPrice !== undefined) {
        whereClause.basePrice.lte = maxPrice;
      }
    }

    // Date filter (tours with departures on or after the specified date)
    if (date) {
      whereClause.departures = {
        some: {
          departDate: {
            gte: new Date(date),
          },
          seatsLeft: {
            gt: 0, // Only include departures with available seats
          },
        },
      };
    }

    // Execute queries in parallel
    const [tours, totalCount, locations, priceRange] = await Promise.all([
      // Get tours with pagination
      prisma.tour.findMany({
        where: whereClause,
        include: {
          locations: {
            include: {
              location: true,
            },
          },
          images: {
            take: 1,
            orderBy: { orderIndex: 'asc' },
          },
          departures: {
            where: {
              departDate: { gte: new Date() },
              seatsLeft: { gt: 0 },
            },
            orderBy: { departDate: 'asc' },
            take: 1,
          },
        },
        orderBy: [
          { createdAt: 'desc' },
        ],
        skip,
        take: limit,
      }),

      // Get total count for pagination
      prisma.tour.count({
        where: whereClause,
      }),

      // Get all locations for filter options
      prisma.location.findMany({
        orderBy: { name: 'asc' },
      }),

      // Get price range for filter options
      prisma.tour.aggregate({
        where: { isActive: true },
        _min: { basePrice: true },
        _max: { basePrice: true },
      }),
    ]);

    // Transform tours data to match API contract
    const transformedTours = tours.map(tour => ({
      id: tour.id,
      slug: tour.slug,
      title: tour.title,
      summary: tour.summary,
      basePrice: Number(tour.basePrice),
      currency: tour.currency,
      durationDays: tour.durationDays,
      image: tour.images[0] ? {
        id: tour.images[0].id,
        url: tour.images[0].url,
        alt: tour.images[0].alt,
        width: tour.images[0].width,
        height: tour.images[0].height,
        orderIndex: tour.images[0].orderIndex,
      } : null,
      locations: tour.locations.map(tl => ({
        id: tl.location.id,
        name: tl.location.name,
        country: tl.location.country,
        slug: tl.location.slug,
      })),
      nextDeparture: tour.departures[0] ? {
        id: tour.departures[0].id,
        tourId: tour.departures[0].tourId,
        departDate: tour.departures[0].departDate.toISOString().split('T')[0],
        seatsTotal: tour.departures[0].seatsTotal,
        seatsLeft: tour.departures[0].seatsLeft,
        priceOverride: tour.departures[0].priceOverride ? Number(tour.departures[0].priceOverride) : null,
        price: tour.departures[0].priceOverride ? Number(tour.departures[0].priceOverride) : Number(tour.basePrice),
      } : null,
    }));

    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    // Prepare response
    const response = {
      tours: transformedTours,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages,
        hasNext,
        hasPrev,
      },
      filters: {
        locations: locations.map(loc => ({
          id: loc.id,
          name: loc.name,
          country: loc.country,
          slug: loc.slug,
        })),
        priceRange: {
          min: Number(priceRange._min.basePrice) || 0,
          max: Number(priceRange._max.basePrice) || 0,
        },
      },
    };

    const duration = Date.now() - startTime;
    logHelpers.apiResponse('GET', '/api/tours', 200, duration);
    logHelpers.performance('tours_listing_response_time', duration);

    // Set cache headers for performance
    return NextResponse.json(response, {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600', // 5 minutes cache
      },
    });

  } catch (error) {
    const duration = Date.now() - startTime;
    logHelpers.error(error as Error, {
      endpoint: '/api/tours',
      method: 'GET',
      queryParams: Object.fromEntries(request.nextUrl.searchParams)
    });
    logHelpers.apiResponse('GET', '/api/tours', 500, duration);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to fetch tours',
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}