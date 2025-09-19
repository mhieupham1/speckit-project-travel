import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { logger, logHelpers } from '@/lib/logger';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'ADMIN') {
      logHelpers.apiResponse('GET', '/api/admin/bookings', 401, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Unauthorized',
          message: 'Admin access required',
        },
        { status: 401 }
      );
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get('search') || undefined;
    const status = searchParams.get('status') || undefined;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    // Build where clause
    const whereClause: any = {};

    // Search filter (customer name, email, phone)
    if (search) {
      whereClause.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Status filter
    if (status && ['PENDING', 'CONFIRMED', 'CANCELLED'].includes(status)) {
      whereClause.status = status;
    }

    // Execute queries in parallel
    const [bookings, totalCount] = await Promise.all([
      // Get bookings with related data
      prisma.booking.findMany({
        where: whereClause,
        include: {
          tour: {
            select: {
              title: true,
              slug: true,
            },
          },
          departure: {
            select: {
              departDate: true,
              price: true,
              priceOverride: true,
            },
          },
        },
        orderBy: [
          { createdAt: 'desc' },
        ],
        skip,
        take: limit,
      }),

      // Get total count
      prisma.booking.count({
        where: whereClause,
      }),
    ]);

    // Transform bookings data
    const transformedBookings = bookings.map(booking => ({
      id: booking.id,
      tourId: booking.tourId,
      departureId: booking.departureId,
      fullName: booking.fullName,
      email: booking.email,
      phone: booking.phone,
      adults: booking.adults,
      children: booking.children,
      notes: booking.notes,
      status: booking.status,
      createdAt: booking.createdAt.toISOString(),
      updatedAt: booking.updatedAt.toISOString(),
      tour: {
        title: booking.tour.title,
        slug: booking.tour.slug,
      },
      departure: {
        departDate: booking.departure.departDate.toISOString(),
        price: booking.departure.priceOverride ? Number(booking.departure.priceOverride) : Number(booking.departure.price),
      },
    }));

    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    const response = {
      bookings: transformedBookings,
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
    logHelpers.apiResponse('GET', '/api/admin/bookings', 200, duration);
    logHelpers.performance('admin_bookings_listing_response_time', duration);

    return NextResponse.json(response);

  } catch (error) {
    const duration = Date.now() - startTime;
    logHelpers.error(error as Error, {
      endpoint: '/api/admin/bookings',
      method: 'GET',
      queryParams: Object.fromEntries(request.nextUrl.searchParams),
    });
    logHelpers.apiResponse('GET', '/api/admin/bookings', 500, duration);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to fetch bookings',
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}