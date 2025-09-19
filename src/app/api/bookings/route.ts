import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { bookingCreateSchema, formatZodError, validateTourSeats } from '@/lib/validations';
import { logger, logHelpers } from '@/lib/logger';
import { generateBookingCode } from '@/lib/utils';
import { rateLimitBooking } from '@/lib/rate-limit';
import { EmailService } from '@/lib/email';

const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  let body: any;

  try {
    // Parse request body first to get email for rate limiting
    body = await request.json();

    // Apply rate limiting
    const rateLimitResult = await rateLimitBooking(request, body.email);
    if (!rateLimitResult.success) {
      return rateLimitResult.response!;
    }

    // Validate request data
    const validationResult = bookingCreateSchema.safeParse(body);
    if (!validationResult.success) {
      logHelpers.apiResponse('POST', '/api/bookings', 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Validation failed',
          issues: formatZodError(validationResult.error),
        },
        { status: 400 }
      );
    }

    const { tourId, departureId, fullName, email, phone, adults, children, notes } = validationResult.data;
    const totalPassengers = adults + children;

    // Start a database transaction for data consistency
    const result = await prisma.$transaction(async (tx) => {
      // 1. Verify tour exists and is active
      const tour = await tx.tour.findUnique({
        where: { id: tourId },
        select: { id: true, isActive: true, title: true },
      });

      if (!tour) {
        throw new Error('TOUR_NOT_FOUND');
      }

      if (!tour.isActive) {
        throw new Error('TOUR_INACTIVE');
      }

      // 2. Verify departure exists and has available seats
      const departure = await tx.departure.findUnique({
        where: { id: departureId },
        select: {
          id: true,
          tourId: true,
          departDate: true,
          seatsTotal: true,
          seatsLeft: true,
        },
      });

      if (!departure) {
        throw new Error('DEPARTURE_NOT_FOUND');
      }

      if (departure.tourId !== tourId) {
        throw new Error('DEPARTURE_TOUR_MISMATCH');
      }

      // Check if departure is in the future
      if (departure.departDate <= new Date()) {
        throw new Error('DEPARTURE_DATE_PAST');
      }

      // Validate seat availability
      const seatValidationErrors = validateTourSeats(adults, children, departure.seatsLeft);
      if (seatValidationErrors.length > 0) {
        throw new Error('INSUFFICIENT_SEATS');
      }

      // 3. Generate unique booking code
      let bookingCode: string;
      let isUnique = false;
      let attempts = 0;

      do {
        bookingCode = generateBookingCode();
        const existingBooking = await tx.booking.findFirst({
          where: { id: bookingCode },
        });
        isUnique = !existingBooking;
        attempts++;
      } while (!isUnique && attempts < 10);

      if (!isUnique) {
        throw new Error('BOOKING_CODE_GENERATION_FAILED');
      }

      // 4. Create the booking
      const booking = await tx.booking.create({
        data: {
          tourId,
          departureId,
          fullName,
          email: email.toLowerCase(),
          phone,
          adults,
          children,
          notes: notes || '',
          status: 'PENDING',
        },
      });

      // 5. Update departure seats
      await tx.departure.update({
        where: { id: departureId },
        data: {
          seatsLeft: {
            decrement: totalPassengers,
          },
        },
      });

      return {
        booking,
        bookingCode,
        tour,
        departure,
      };
    });

    // Send confirmation email to customer (async, don't wait)
    EmailService.sendBookingConfirmation({
      customerName: fullName,
      bookingCode: result.bookingCode,
      tourTitle: result.tour.title,
      departureDate: result.departure.departDate.toISOString().split('T')[0],
      totalPassengers: totalPassengers,
      adults: adults,
      children: children,
      customerEmail: email.toLowerCase(),
      notes: notes,
    }).catch(error => {
      logHelpers.error(error, {
        context: 'booking_confirmation_email',
        bookingId: result.booking.id,
        customerEmail: email.toLowerCase(),
      });
    });

    // Log successful booking
    logHelpers.business('booking_created', {
      bookingId: result.booking.id,
      tourId,
      departureId,
      passengers: totalPassengers,
      email: email.toLowerCase(),
    });

    // Prepare response
    const response = {
      id: result.booking.id,
      bookingCode: result.bookingCode,
      status: 'pending',
      message: `Booking successful! Your booking code is ${result.bookingCode}. We will send a confirmation email to ${email}.`,
    };

    const duration = Date.now() - startTime;
    logHelpers.apiResponse('POST', '/api/bookings', 201, duration);

    return NextResponse.json(response, {
      status: 201,
      headers: rateLimitResult.headers
    });

  } catch (error) {
    const duration = Date.now() - startTime;

    // Handle specific business logic errors
    if (error instanceof Error) {
      switch (error.message) {
        case 'TOUR_NOT_FOUND':
          logHelpers.apiResponse('POST', '/api/bookings', 404, duration);
          return NextResponse.json(
            {
              error: 'Tour not found',
              message: 'The specified tour does not exist',
            },
            { status: 404 }
          );

        case 'TOUR_INACTIVE':
          logHelpers.apiResponse('POST', '/api/bookings', 400, duration);
          return NextResponse.json(
            {
              error: 'Tour not available',
              message: 'This tour is currently not available for booking',
            },
            { status: 400 }
          );

        case 'DEPARTURE_NOT_FOUND':
          logHelpers.apiResponse('POST', '/api/bookings', 404, duration);
          return NextResponse.json(
            {
              error: 'Departure not found',
              message: 'The specified departure does not exist',
            },
            { status: 404 }
          );

        case 'DEPARTURE_TOUR_MISMATCH':
          logHelpers.apiResponse('POST', '/api/bookings', 400, duration);
          return NextResponse.json(
            {
              error: 'Invalid departure',
              message: 'The departure does not belong to the specified tour',
            },
            { status: 400 }
          );

        case 'DEPARTURE_DATE_PAST':
          logHelpers.apiResponse('POST', '/api/bookings', 400, duration);
          return NextResponse.json(
            {
              error: 'Invalid departure date',
              message: 'Cannot book departures in the past',
            },
            { status: 400 }
          );

        case 'INSUFFICIENT_SEATS':
          logHelpers.apiResponse('POST', '/api/bookings', 409, duration);
          return NextResponse.json(
            {
              error: 'Insufficient seats available',
              message: 'Not enough seats available for the requested number of passengers',
            },
            { status: 409 }
          );

        case 'BOOKING_CODE_GENERATION_FAILED':
          logHelpers.apiResponse('POST', '/api/bookings', 500, duration);
          return NextResponse.json(
            {
              error: 'Booking failed',
              message: 'Unable to generate booking code. Please try again.',
            },
            { status: 500 }
          );
      }
    }

    // Log unexpected errors
    logHelpers.error(error as Error, {
      endpoint: '/api/bookings',
      method: 'POST',
      body,
    });
    logHelpers.apiResponse('POST', '/api/bookings', 500, duration);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to create booking. Please try again.',
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}