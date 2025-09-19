import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { logger, logHelpers } from '@/lib/logger';
import { departureUpdateSchema, formatZodError } from '@/lib/validations';

const prisma = new PrismaClient();

interface RouteParams {
  params: {
    id: string;
  };
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const startTime = Date.now();
  const { id } = params;

  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'ADMIN') {
      logHelpers.apiResponse('PUT', `/api/admin/departures/${id}`, 401, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Unauthorized',
          message: 'Admin access required',
        },
        { status: 401 }
      );
    }

    // Validate departure ID
    if (!id || typeof id !== 'string') {
      logHelpers.apiResponse('PUT', `/api/admin/departures/${id}`, 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Invalid departure ID',
          message: 'Departure ID is required and must be a valid string',
        },
        { status: 400 }
      );
    }

    // Parse request body
    const body = await request.json();

    // Validate request data
    const validationResult = departureUpdateSchema.safeParse(body);
    if (!validationResult.success) {
      logHelpers.apiResponse('PUT', `/api/admin/departures/${id}`, 400, Date.now() - startTime);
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
      // 1. Check if departure exists
      const existingDeparture = await tx.departure.findUnique({
        where: { id },
        include: {
          tour: {
            select: { id: true, title: true },
          },
          bookings: {
            where: {
              status: { in: ['PENDING', 'CONFIRMED'] },
            },
          },
        },
      });

      if (!existingDeparture) {
        throw new Error('DEPARTURE_NOT_FOUND');
      }

      // Store old values for audit logging
      const oldValues = {
        departDate: existingDeparture.departDate.toISOString().split('T')[0],
        seatsTotal: existingDeparture.seatsTotal,
        seatsLeft: existingDeparture.seatsLeft,
        priceOverride: existingDeparture.priceOverride ? Number(existingDeparture.priceOverride) : null,
      };

      // 2. Check for date conflicts if departure date is being updated
      if (departDate && departDate !== existingDeparture.departDate.toISOString().split('T')[0]) {
        const conflictingDeparture = await tx.departure.findFirst({
          where: {
            tourId: existingDeparture.tourId,
            departDate: new Date(departDate),
            id: { not: id },
          },
        });

        if (conflictingDeparture) {
          throw new Error('DEPARTURE_DATE_EXISTS');
        }

        // Validate departure date is in the future
        if (new Date(departDate) <= new Date()) {
          throw new Error('DEPARTURE_DATE_PAST');
        }
      }

      // 3. Check seat constraints if seatsTotal is being updated
      const currentBookedSeats = existingDeparture.seatsTotal - existingDeparture.seatsLeft;
      if (seatsTotal !== undefined && seatsTotal < currentBookedSeats) {
        throw new Error('INSUFFICIENT_TOTAL_SEATS');
      }

      // 4. Calculate new seatsLeft if seatsTotal is updated
      const newSeatsLeft = seatsTotal !== undefined
        ? seatsTotal - currentBookedSeats
        : existingDeparture.seatsLeft;

      // 5. Update the departure
      const updateData: any = {};
      if (departDate !== undefined) updateData.departDate = new Date(departDate);
      if (seatsTotal !== undefined) {
        updateData.seatsTotal = seatsTotal;
        updateData.seatsLeft = newSeatsLeft;
      }
      if (priceOverride !== undefined) updateData.priceOverride = priceOverride;

      const updatedDeparture = await tx.departure.update({
        where: { id },
        data: updateData,
        include: {
          tour: {
            select: { id: true, title: true },
          },
        },
      });

      // Create audit log entry
      await tx.auditLog.create({
        data: {
          userId: session.user.id!,
          action: 'UPDATE',
          entityType: 'Departure',
          entityId: id,
          oldValues: JSON.stringify(oldValues),
          newValues: JSON.stringify({
            departDate: updatedDeparture.departDate.toISOString().split('T')[0],
            seatsTotal: updatedDeparture.seatsTotal,
            seatsLeft: updatedDeparture.seatsLeft,
            priceOverride: updatedDeparture.priceOverride ? Number(updatedDeparture.priceOverride) : null,
          }),
        },
      });

      return updatedDeparture;
    });

    // Log admin action
    logHelpers.business('departure_updated', {
      departureId: id,
      tourId: result.tourId,
      adminId: session.user.id,
      changes: Object.keys(validationResult.data),
    });

    // Prepare response
    const response = {
      id: result.id,
      tourId: result.tourId,
      departDate: result.departDate.toISOString().split('T')[0],
      seatsTotal: result.seatsTotal,
      seatsLeft: result.seatsLeft,
      priceOverride: result.priceOverride ? Number(result.priceOverride) : null,
      message: `Departure updated successfully for ${result.tour.title}`,
    };

    const duration = Date.now() - startTime;
    logHelpers.apiResponse('PUT', `/api/admin/departures/${id}`, 200, duration);

    return NextResponse.json(response);

  } catch (error) {
    const duration = Date.now() - startTime;

    // Handle specific business logic errors
    if (error instanceof Error) {
      switch (error.message) {
        case 'DEPARTURE_NOT_FOUND':
          logHelpers.apiResponse('PUT', `/api/admin/departures/${id}`, 404, duration);
          return NextResponse.json(
            {
              error: 'Departure not found',
              message: 'The specified departure does not exist',
            },
            { status: 404 }
          );

        case 'DEPARTURE_DATE_EXISTS':
          logHelpers.apiResponse('PUT', `/api/admin/departures/${id}`, 409, duration);
          return NextResponse.json(
            {
              error: 'Departure date conflict',
              message: 'Another departure for this date already exists',
            },
            { status: 409 }
          );

        case 'DEPARTURE_DATE_PAST':
          logHelpers.apiResponse('PUT', `/api/admin/departures/${id}`, 400, duration);
          return NextResponse.json(
            {
              error: 'Invalid departure date',
              message: 'Departure date must be in the future',
            },
            { status: 400 }
          );

        case 'INSUFFICIENT_TOTAL_SEATS':
          logHelpers.apiResponse('PUT', `/api/admin/departures/${id}`, 400, duration);
          return NextResponse.json(
            {
              error: 'Invalid seat count',
              message: 'Total seats cannot be less than already booked seats',
            },
            { status: 400 }
          );
      }
    }

    // Log unexpected errors
    logHelpers.error(error as Error, {
      endpoint: `/api/admin/departures/${id}`,
      method: 'PUT',
      departureId: id,
      body,
    });
    logHelpers.apiResponse('PUT', `/api/admin/departures/${id}`, 500, duration);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to update departure. Please try again.',
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const startTime = Date.now();
  const { id } = params;

  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'ADMIN') {
      logHelpers.apiResponse('DELETE', `/api/admin/departures/${id}`, 401, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Unauthorized',
          message: 'Admin access required',
        },
        { status: 401 }
      );
    }

    // Validate departure ID
    if (!id || typeof id !== 'string') {
      logHelpers.apiResponse('DELETE', `/api/admin/departures/${id}`, 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Invalid departure ID',
          message: 'Departure ID is required and must be a valid string',
        },
        { status: 400 }
      );
    }

    // Start a database transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Check if departure exists
      const departure = await tx.departure.findUnique({
        where: { id },
        include: {
          tour: {
            select: { id: true, title: true },
          },
          bookings: {
            where: {
              status: { in: ['PENDING', 'CONFIRMED'] },
            },
          },
        },
      });

      if (!departure) {
        throw new Error('DEPARTURE_NOT_FOUND');
      }

      // 2. Check if departure has active bookings
      if (departure.bookings.length > 0) {
        throw new Error('DEPARTURE_HAS_BOOKINGS');
      }

      // Store departure data for audit log
      const departureData = {
        tourId: departure.tourId,
        departDate: departure.departDate.toISOString().split('T')[0],
        seatsTotal: departure.seatsTotal,
        seatsLeft: departure.seatsLeft,
        priceOverride: departure.priceOverride ? Number(departure.priceOverride) : null,
      };

      // 3. Delete any cancelled bookings first
      await tx.booking.deleteMany({
        where: {
          departureId: id,
          status: 'CANCELLED',
        },
      });

      // 4. Delete the departure
      await tx.departure.delete({
        where: { id },
      });

      // Create audit log entry
      await tx.auditLog.create({
        data: {
          userId: session.user.id!,
          action: 'DELETE',
          entityType: 'Departure',
          entityId: id,
          oldValues: JSON.stringify(departureData),
          newValues: JSON.stringify({}),
        },
      });

      return { departure, tour: departure.tour };
    });

    // Log admin action
    logHelpers.business('departure_deleted', {
      departureId: id,
      tourId: result.departure.tourId,
      adminId: session.user.id,
      departDate: result.departure.departDate.toISOString().split('T')[0],
    });

    // Prepare response
    const response = {
      id: result.departure.id,
      tourId: result.departure.tourId,
      departDate: result.departure.departDate.toISOString().split('T')[0],
      message: `Departure deleted successfully for ${result.tour.title}`,
    };

    const duration = Date.now() - startTime;
    logHelpers.apiResponse('DELETE', `/api/admin/departures/${id}`, 200, duration);

    return NextResponse.json(response);

  } catch (error) {
    const duration = Date.now() - startTime;

    // Handle specific business logic errors
    if (error instanceof Error) {
      switch (error.message) {
        case 'DEPARTURE_NOT_FOUND':
          logHelpers.apiResponse('DELETE', `/api/admin/departures/${id}`, 404, duration);
          return NextResponse.json(
            {
              error: 'Departure not found',
              message: 'The specified departure does not exist',
            },
            { status: 404 }
          );

        case 'DEPARTURE_HAS_BOOKINGS':
          logHelpers.apiResponse('DELETE', `/api/admin/departures/${id}`, 409, duration);
          return NextResponse.json(
            {
              error: 'Cannot delete departure',
              message: 'Departure has active bookings and cannot be deleted',
            },
            { status: 409 }
          );
      }
    }

    // Log unexpected errors
    logHelpers.error(error as Error, {
      endpoint: `/api/admin/departures/${id}`,
      method: 'DELETE',
      departureId: id,
    });
    logHelpers.apiResponse('DELETE', `/api/admin/departures/${id}`, 500, duration);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to delete departure. Please try again.',
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}