import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { logger, logHelpers } from '@/lib/logger';
import { departureCreateSchema, formatZodError } from '@/lib/validations';

const prisma = new PrismaClient();

interface RouteParams {
  params: {
    tourId: string;
  };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const startTime = Date.now();
  const { tourId } = params;

  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'ADMIN') {
      logHelpers.apiResponse('GET', `/api/admin/tours/${tourId}/departures`, 401, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Unauthorized',
          message: 'Admin access required',
        },
        { status: 401 }
      );
    }

    // Validate tour ID
    if (!tourId || typeof tourId !== 'string') {
      logHelpers.apiResponse('GET', `/api/admin/tours/${tourId}/departures`, 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Invalid tour ID',
          message: 'Tour ID is required and must be a valid string',
        },
        { status: 400 }
      );
    }

    // Check if tour exists
    const tour = await prisma.tour.findUnique({
      where: { id: tourId },
      select: { id: true, title: true },
    });

    if (!tour) {
      logHelpers.apiResponse('GET', `/api/admin/tours/${tourId}/departures`, 404, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Tour not found',
          message: 'The specified tour does not exist',
        },
        { status: 404 }
      );
    }

    // Get all departures for the tour
    const departures = await prisma.departure.findMany({
      where: { tourId },
      include: {
        _count: {
          select: {
            bookings: true,
          },
        },
      },
      orderBy: { departDate: 'asc' },
    });

    // Transform departures data for admin view
    const transformedDepartures = departures.map(departure => ({
      id: departure.id,
      tourId: departure.tourId,
      departDate: departure.departDate.toISOString().split('T')[0],
      seatsTotal: departure.seatsTotal,
      seatsLeft: departure.seatsLeft,
      priceOverride: departure.priceOverride ? Number(departure.priceOverride) : null,
      createdAt: departure.createdAt.toISOString(),
      updatedAt: departure.updatedAt.toISOString(),
      stats: {
        totalBookings: departure._count.bookings,
        seatsBooked: departure.seatsTotal - departure.seatsLeft,
      },
    }));

    const response = {
      tourId,
      tourTitle: tour.title,
      departures: transformedDepartures,
    };

    const duration = Date.now() - startTime;
    logHelpers.apiResponse('GET', `/api/admin/tours/${tourId}/departures`, 200, duration);

    return NextResponse.json(response);

  } catch (error) {
    const duration = Date.now() - startTime;
    logHelpers.error(error as Error, {
      endpoint: `/api/admin/tours/${tourId}/departures`,
      method: 'GET',
      tourId,
    });
    logHelpers.apiResponse('GET', `/api/admin/tours/${tourId}/departures`, 500, duration);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to fetch departures',
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const startTime = Date.now();
  const { tourId } = params;

  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'ADMIN') {
      logHelpers.apiResponse('POST', `/api/admin/tours/${tourId}/departures`, 401, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Unauthorized',
          message: 'Admin access required',
        },
        { status: 401 }
      );
    }

    // Validate tour ID
    if (!tourId || typeof tourId !== 'string') {
      logHelpers.apiResponse('POST', `/api/admin/tours/${tourId}/departures`, 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Invalid tour ID',
          message: 'Tour ID is required and must be a valid string',
        },
        { status: 400 }
      );
    }

    // Parse request body
    const body = await request.json();

    // Validate request data
    const validationResult = departureCreateSchema.safeParse(body);
    if (!validationResult.success) {
      logHelpers.apiResponse('POST', `/api/admin/tours/${tourId}/departures`, 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Validation failed',
          issues: formatZodError(validationResult.error),
        },
        { status: 400 }
      );
    }

    const { departDate, seatsTotal, priceOverride } = validationResult.data;

    // Start a database transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Check if tour exists
      const tour = await tx.tour.findUnique({
        where: { id: tourId },
        select: { id: true, title: true, isActive: true },
      });

      if (!tour) {
        throw new Error('TOUR_NOT_FOUND');
      }

      // 2. Check for duplicate departure date
      const existingDeparture = await tx.departure.findFirst({
        where: {
          tourId,
          departDate: new Date(departDate),
        },
      });

      if (existingDeparture) {
        throw new Error('DEPARTURE_DATE_EXISTS');
      }

      // 3. Validate departure date is in the future
      if (new Date(departDate) <= new Date()) {
        throw new Error('DEPARTURE_DATE_PAST');
      }

      // 4. Create the departure
      const departure = await tx.departure.create({
        data: {
          tourId,
          departDate: new Date(departDate),
          seatsTotal,
          seatsLeft: seatsTotal,
          priceOverride: priceOverride || null,
        },
      });

      // Create audit log entry
      await tx.auditLog.create({
        data: {
          userId: session.user.id!,
          action: 'CREATE',
          entityType: 'Departure',
          entityId: departure.id,
          oldValues: JSON.stringify({}),
          newValues: JSON.stringify({
            tourId,
            departDate,
            seatsTotal,
            priceOverride,
          }),
        },
      });

      return { departure, tour };
    });

    // Log admin action
    logHelpers.business('departure_created', {
      departureId: result.departure.id,
      tourId,
      adminId: session.user.id,
      departDate,
      seatsTotal,
    });

    // Prepare response
    const response = {
      id: result.departure.id,
      tourId,
      departDate: result.departure.departDate.toISOString().split('T')[0],
      seatsTotal: result.departure.seatsTotal,
      seatsLeft: result.departure.seatsLeft,
      priceOverride: result.departure.priceOverride ? Number(result.departure.priceOverride) : null,
      message: `Departure created successfully for ${result.tour.title}`,
    };

    const duration = Date.now() - startTime;
    logHelpers.apiResponse('POST', `/api/admin/tours/${tourId}/departures`, 201, duration);

    return NextResponse.json(response, { status: 201 });

  } catch (error) {
    const duration = Date.now() - startTime;

    // Handle specific business logic errors
    if (error instanceof Error) {
      switch (error.message) {
        case 'TOUR_NOT_FOUND':
          logHelpers.apiResponse('POST', `/api/admin/tours/${tourId}/departures`, 404, duration);
          return NextResponse.json(
            {
              error: 'Tour not found',
              message: 'The specified tour does not exist',
            },
            { status: 404 }
          );

        case 'DEPARTURE_DATE_EXISTS':
          logHelpers.apiResponse('POST', `/api/admin/tours/${tourId}/departures`, 409, duration);
          return NextResponse.json(
            {
              error: 'Departure already exists',
              message: 'A departure for this date already exists',
            },
            { status: 409 }
          );

        case 'DEPARTURE_DATE_PAST':
          logHelpers.apiResponse('POST', `/api/admin/tours/${tourId}/departures`, 400, duration);
          return NextResponse.json(
            {
              error: 'Invalid departure date',
              message: 'Departure date must be in the future',
            },
            { status: 400 }
          );
      }
    }

    // Log unexpected errors
    logHelpers.error(error as Error, {
      endpoint: `/api/admin/tours/${tourId}/departures`,
      method: 'POST',
      tourId,
      body,
    });
    logHelpers.apiResponse('POST', `/api/admin/tours/${tourId}/departures`, 500, duration);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to create departure. Please try again.',
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}