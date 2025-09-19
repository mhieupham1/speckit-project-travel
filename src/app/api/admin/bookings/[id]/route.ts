import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { logger, logHelpers } from '@/lib/logger';
import { z } from 'zod';
import { AuditLogger } from '@/lib/audit';
import { rateLimitAdmin } from '@/lib/rate-limit';
import { EmailService } from '@/lib/email';

const prisma = new PrismaClient();

const bookingUpdateSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'CANCELLED']),
});

interface RouteParams {
  params: {
    id: string;
  };
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const startTime = Date.now();
  const { id } = params;
  let body: any;

  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'ADMIN') {
      logHelpers.apiResponse('PUT', `/api/admin/bookings/${id}`, 401, Date.now() - startTime);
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

    // Validate booking ID
    if (!id || typeof id !== 'string') {
      logHelpers.apiResponse('PUT', `/api/admin/bookings/${id}`, 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Invalid booking ID',
          message: 'Booking ID is required and must be a valid string',
        },
        { status: 400 }
      );
    }

    // Parse and validate request body
    body = await request.json();
    const validationResult = bookingUpdateSchema.safeParse(body);

    if (!validationResult.success) {
      logHelpers.apiResponse('PUT', `/api/admin/bookings/${id}`, 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Validation failed',
          message: 'Invalid status value',
        },
        { status: 400 }
      );
    }

    const { status } = validationResult.data;

    // Start database transaction
    const result = await prisma.$transaction(async (tx) => {
      // Check if booking exists
      const existingBooking = await tx.booking.findUnique({
        where: { id },
        include: {
          tour: {
            select: { title: true },
          },
          departure: {
            select: { departDate: true, seatsLeft: true },
          },
        },
      });

      if (!existingBooking) {
        throw new Error('BOOKING_NOT_FOUND');
      }

      // Store old values for audit log
      const oldValues = {
        status: existingBooking.status,
      };

      // Update seat availability if status changes affect it
      const totalPassengers = existingBooking.adults + existingBooking.children;

      if (existingBooking.status === 'CONFIRMED' && status === 'CANCELLED') {
        // Release seats when cancelling a confirmed booking
        await tx.departure.update({
          where: { id: existingBooking.departureId },
          data: {
            seatsLeft: {
              increment: totalPassengers,
            },
          },
        });
      } else if (existingBooking.status === 'PENDING' && status === 'CANCELLED') {
        // Release seats when cancelling a pending booking (seats were already reserved)
        await tx.departure.update({
          where: { id: existingBooking.departureId },
          data: {
            seatsLeft: {
              increment: totalPassengers,
            },
          },
        });
      } else if (existingBooking.status === 'CANCELLED' && status === 'CONFIRMED') {
        // Check if seats are available when confirming a cancelled booking
        if (existingBooking.departure.seatsLeft < totalPassengers) {
          throw new Error('INSUFFICIENT_SEATS');
        }

        // Reserve seats again
        await tx.departure.update({
          where: { id: existingBooking.departureId },
          data: {
            seatsLeft: {
              decrement: totalPassengers,
            },
          },
        });
      }

      // Update booking status
      const updatedBooking = await tx.booking.update({
        where: { id },
        data: { status },
        include: {
          tour: {
            select: { title: true },
          },
        },
      });

      return { updatedBooking, oldValues };
    });

    // Create audit log entry using standardized service
    await AuditLogger.logBookingStatusUpdated(
      session.user.id!,
      id,
      result.oldValues.status,
      status
    );

    // Send email notification to customer (async, don't wait)
    if (result.oldValues.status !== status) {
      EmailService.sendBookingStatusUpdate({
        customerName: result.updatedBooking.fullName,
        bookingCode: result.updatedBooking.id,
        tourTitle: result.updatedBooking.tour?.title || 'Tour',
        oldStatus: result.oldValues.status,
        newStatus: status,
        customerEmail: result.updatedBooking.email,
      }).catch(error => {
        logHelpers.error(error, {
          context: 'booking_status_email_notification',
          bookingId: id,
          customerEmail: result.updatedBooking.email,
        });
      });
    }

    // Log admin action
    logHelpers.business('booking_status_updated', {
      bookingId: id,
      adminId: session.user.id,
      oldStatus: result.oldValues.status,
      newStatus: status,
      customerEmail: result.updatedBooking.email,
    });

    const response = {
      id: result.updatedBooking.id,
      status: result.updatedBooking.status,
      message: `Booking status updated successfully`,
    };

    const duration = Date.now() - startTime;
    logHelpers.apiResponse('PUT', `/api/admin/bookings/${id}`, 200, duration);

    return NextResponse.json(response, {
      headers: rateLimitResult.headers
    });

  } catch (error) {
    const duration = Date.now() - startTime;

    // Handle specific business logic errors
    if (error instanceof Error) {
      switch (error.message) {
        case 'BOOKING_NOT_FOUND':
          logHelpers.apiResponse('PUT', `/api/admin/bookings/${id}`, 404, duration);
          return NextResponse.json(
            {
              error: 'Booking not found',
              message: 'The specified booking does not exist',
            },
            { status: 404 }
          );

        case 'INSUFFICIENT_SEATS':
          logHelpers.apiResponse('PUT', `/api/admin/bookings/${id}`, 409, duration);
          return NextResponse.json(
            {
              error: 'Insufficient seats',
              message: 'Not enough seats available to confirm this booking',
            },
            { status: 409 }
          );
      }
    }

    // Log unexpected errors
    logHelpers.error(error as Error, {
      endpoint: `/api/admin/bookings/${id}`,
      method: 'PUT',
      bookingId: id,
      body,
    });
    logHelpers.apiResponse('PUT', `/api/admin/bookings/${id}`, 500, duration);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to update booking. Please try again.',
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}