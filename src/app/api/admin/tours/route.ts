import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { logger, logHelpers } from '@/lib/logger';
import { tourCreateSchema, formatZodError } from '@/lib/validations';
import { AuditLogger } from '@/lib/audit';
import { rateLimitAdmin } from '@/lib/rate-limit';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'ADMIN') {
      logHelpers.apiResponse('GET', '/api/admin/tours', 401, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Unauthorized',
          message: 'Admin access required',
        },
        { status: 401 }
      );
    }

    // Parse query parameters for admin filtering
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get('search') || undefined;
    const status = searchParams.get('status') || undefined; // 'active', 'inactive', 'all'
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    // Build where clause for admin view
    const whereClause: any = {};

    // Search filter (title and summary)
    if (search) {
      whereClause.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { summary: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Status filter (admin can see all tours including inactive)
    if (status === 'active') {
      whereClause.isActive = true;
    } else if (status === 'inactive') {
      whereClause.isActive = false;
    }
    // If status is 'all' or undefined, show all tours

    // Execute queries in parallel
    const [tours, totalCount] = await Promise.all([
      // Get tours with all related data for admin view
      prisma.tour.findMany({
        where: whereClause,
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
            take: 1,
            orderBy: { orderIndex: 'asc' },
          },
          departures: {
            orderBy: { departDate: 'asc' },
          },
          _count: {
            select: {
              bookings: true,
            },
          },
        },
        orderBy: [
          { updatedAt: 'desc' },
        ],
        skip,
        take: limit,
      }),

      // Get total count for pagination
      prisma.tour.count({
        where: whereClause,
      }),
    ]);

    // Transform tours data for admin view
    const transformedTours = tours.map(tour => ({
      id: tour.id,
      slug: tour.slug,
      title: tour.title,
      summary: tour.summary,
      basePrice: Number(tour.basePrice),
      currency: tour.currency,
      durationDays: tour.durationDays,
      isActive: tour.isActive,
      createdAt: tour.createdAt.toISOString(),
      updatedAt: tour.updatedAt.toISOString(),

      // First image for thumbnail
      image: tour.images[0] ? {
        id: tour.images[0].id,
        url: tour.images[0].url,
        alt: tour.images[0].alt,
        width: tour.images[0].width,
        height: tour.images[0].height,
      } : null,

      // Locations
      locations: tour.locations.map(tl => ({
        id: tl.location.id,
        name: tl.location.name,
        country: tl.location.country,
        slug: tl.location.slug,
      })),

      // Admin stats
      stats: {
        totalBookings: tour._count.bookings,
        totalDepartures: tour.departures.length,
        upcomingDepartures: tour.departures.filter(d => d.departDate > new Date()).length,
        totalSeats: tour.departures.reduce((sum, d) => sum + d.seatsTotal, 0),
        availableSeats: tour.departures.reduce((sum, d) => sum + d.seatsLeft, 0),
      },
    }));

    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    // Prepare admin response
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
    };

    const duration = Date.now() - startTime;
    logHelpers.apiResponse('GET', '/api/admin/tours', 200, duration);
    logHelpers.performance('admin_tours_listing_response_time', duration);

    // Log admin action
    logHelpers.business('admin_tours_viewed', {
      adminId: session.user.id,
      search,
      status,
      page,
      total: totalCount,
    });

    return NextResponse.json(response);

  } catch (error) {
    const duration = Date.now() - startTime;
    logHelpers.error(error as Error, {
      endpoint: '/api/admin/tours',
      method: 'GET',
      queryParams: Object.fromEntries(request.nextUrl.searchParams),
    });
    logHelpers.apiResponse('GET', '/api/admin/tours', 500, duration);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to fetch admin tours',
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  let body: any;

  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'ADMIN') {
      logHelpers.apiResponse('POST', '/api/admin/tours', 401, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Unauthorized',
          message: 'Admin access required',
        },
        { status: 401 }
      );
    }

    // Apply rate limiting
    const rateLimitResult = await rateLimitAdmin(request, session.user.id);
    if (!rateLimitResult.success) {
      return rateLimitResult.response!;
    }

    // Parse request body
    body = await request.json();

    // Validate request data
    const validationResult = tourCreateSchema.safeParse(body);
    if (!validationResult.success) {
      logHelpers.apiResponse('POST', '/api/admin/tours', 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Validation failed',
          issues: formatZodError(validationResult.error),
        },
        { status: 400 }
      );
    }

    const { title, summary, descriptionMd, basePrice, currency, durationDays, locationIds, images } = validationResult.data;

    // Start a database transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Check if slug already exists
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      const existingTour = await tx.tour.findFirst({
        where: { slug },
      });

      if (existingTour) {
        throw new Error('SLUG_EXISTS');
      }

      // 2. Verify all location IDs exist
      if (locationIds && locationIds.length > 0) {
        const locations = await tx.location.findMany({
          where: { id: { in: locationIds } },
        });

        if (locations.length !== locationIds.length) {
          throw new Error('INVALID_LOCATIONS');
        }
      }

      // 3. Create the tour
      const tour = await tx.tour.create({
        data: {
          title,
          slug,
          summary,
          descriptionMd: descriptionMd || '',
          basePrice,
          currency,
          durationDays,
          isActive: true,
        },
      });

      // 4. Create tour-location relationships
      if (locationIds && locationIds.length > 0) {
        await tx.tourLocation.createMany({
          data: locationIds.map(locationId => ({
            tourId: tour.id,
            locationId,
          })),
        });
      }

      // 5. Create image records if provided
      if (images && images.length > 0) {
        await tx.image.createMany({
          data: images.map((image, index) => ({
            tourId: tour.id,
            url: image.url,
            alt: image.alt || `${title} - Image ${index + 1}`,
            width: image.width || 1200,
            height: image.height || 800,
            orderIndex: index,
          })),
        });
      }

      return tour;
    });

    // Create audit log entry
    await AuditLogger.logTourCreated(
      session.user.id!,
      result.id,
      {
        title,
        slug: result.slug,
        summary,
        basePrice,
        currency,
        durationDays,
        locationIds,
        imageCount: images?.length || 0,
      }
    );

    // Log admin action
    logHelpers.business('tour_created', {
      tourId: result.id,
      adminId: session.user.id,
      title,
      locationCount: locationIds?.length || 0,
      imageCount: images?.length || 0,
    });

    // Prepare response
    const response = {
      id: result.id,
      slug: result.slug,
      title: result.title,
      message: `Tour "${title}" created successfully`,
    };

    const duration = Date.now() - startTime;
    logHelpers.apiResponse('POST', '/api/admin/tours', 201, duration);

    return NextResponse.json(response, {
      status: 201,
      headers: rateLimitResult.headers
    });

  } catch (error) {
    const duration = Date.now() - startTime;

    // Handle specific business logic errors
    if (error instanceof Error) {
      switch (error.message) {
        case 'SLUG_EXISTS':
          logHelpers.apiResponse('POST', '/api/admin/tours', 409, duration);
          return NextResponse.json(
            {
              error: 'Tour already exists',
              message: 'A tour with this title already exists',
            },
            { status: 409 }
          );

        case 'INVALID_LOCATIONS':
          logHelpers.apiResponse('POST', '/api/admin/tours', 400, duration);
          return NextResponse.json(
            {
              error: 'Invalid locations',
              message: 'One or more location IDs are invalid',
            },
            { status: 400 }
          );
      }
    }

    // Log unexpected errors
    logHelpers.error(error as Error, {
      endpoint: '/api/admin/tours',
      method: 'POST',
      body,
    });
    logHelpers.apiResponse('POST', '/api/admin/tours', 500, duration);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to create tour. Please try again.',
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}