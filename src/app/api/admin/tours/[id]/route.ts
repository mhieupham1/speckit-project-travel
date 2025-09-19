import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { logger, logHelpers } from '@/lib/logger';
import { tourUpdateSchema, formatZodError } from '@/lib/validations';
import { AuditLogger } from '@/lib/audit';
import { rateLimitAdmin } from '@/lib/rate-limit';

const prisma = new PrismaClient();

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
      logHelpers.apiResponse('PUT', `/api/admin/tours/${id}`, 401, Date.now() - startTime);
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

    // Validate tour ID
    if (!id || typeof id !== 'string') {
      logHelpers.apiResponse('PUT', `/api/admin/tours/${id}`, 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Invalid tour ID',
          message: 'Tour ID is required and must be a valid string',
        },
        { status: 400 }
      );
    }

    // Parse request body
    body = await request.json();

    // Validate request data
    const validationResult = tourUpdateSchema.safeParse(body);
    if (!validationResult.success) {
      logHelpers.apiResponse('PUT', `/api/admin/tours/${id}`, 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Validation failed',
          issues: formatZodError(validationResult.error),
        },
        { status: 400 }
      );
    }

    const { title, summary, descriptionMd, basePrice, currency, durationDays, isActive, locationIds, images } = validationResult.data;

    // Start a database transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Check if tour exists
      const existingTour = await tx.tour.findUnique({
        where: { id },
        include: {
          locations: true,
          images: true,
        },
      });

      if (!existingTour) {
        throw new Error('TOUR_NOT_FOUND');
      }

      // Store old values for audit logging
      const oldValues = {
        title: existingTour.title,
        summary: existingTour.summary,
        descriptionMd: existingTour.descriptionMd,
        basePrice: Number(existingTour.basePrice),
        currency: existingTour.currency,
        durationDays: existingTour.durationDays,
        isActive: existingTour.isActive,
        locationIds: existingTour.locations.map(tl => tl.locationId),
        imageCount: existingTour.images.length,
      };

      // 2. If title is being updated, check slug uniqueness
      let slug = existingTour.slug;
      if (title && title !== existingTour.title) {
        slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        const slugConflict = await tx.tour.findFirst({
          where: {
            slug,
            id: { not: id },
          },
        });

        if (slugConflict) {
          throw new Error('SLUG_EXISTS');
        }
      }

      // 3. Verify all location IDs exist if provided
      if (locationIds && locationIds.length > 0) {
        const locations = await tx.location.findMany({
          where: { id: { in: locationIds } },
        });

        if (locations.length !== locationIds.length) {
          throw new Error('INVALID_LOCATIONS');
        }
      }

      // 4. Update the tour
      const updateData: any = {};
      if (title !== undefined) {
        updateData.title = title;
        updateData.slug = slug;
      }
      if (summary !== undefined) updateData.summary = summary;
      if (descriptionMd !== undefined) updateData.descriptionMd = descriptionMd;
      if (basePrice !== undefined) updateData.basePrice = basePrice;
      if (currency !== undefined) updateData.currency = currency;
      if (durationDays !== undefined) updateData.durationDays = durationDays;
      if (isActive !== undefined) updateData.isActive = isActive;

      const updatedTour = await tx.tour.update({
        where: { id },
        data: updateData,
      });

      // 5. Update tour-location relationships if provided
      if (locationIds !== undefined) {
        // Delete existing relationships
        await tx.tourLocation.deleteMany({
          where: { tourId: id },
        });

        // Create new relationships
        if (locationIds.length > 0) {
          await tx.tourLocation.createMany({
            data: locationIds.map(locationId => ({
              tourId: id,
              locationId,
            })),
          });
        }
      }

      // 6. Update images if provided
      if (images !== undefined) {
        // Delete existing images
        await tx.image.deleteMany({
          where: { tourId: id },
        });

        // Create new images
        if (images.length > 0) {
          await tx.image.createMany({
            data: images.map((image, index) => ({
              tourId: id,
              url: image.url,
              alt: image.alt || `${title || existingTour.title} - Image ${index + 1}`,
              width: image.width || 1200,
              height: image.height || 800,
              orderIndex: index,
            })),
          });
        }
      }

      return { updatedTour, oldValues };
    });

    // Create audit log entry using standardized service
    const newValues = {
      title: title || result.updatedTour.title,
      summary: summary || result.updatedTour.summary,
      descriptionMd: descriptionMd || result.updatedTour.descriptionMd,
      basePrice: basePrice || Number(result.updatedTour.basePrice),
      currency: currency || result.updatedTour.currency,
      durationDays: durationDays || result.updatedTour.durationDays,
      isActive: isActive !== undefined ? isActive : result.updatedTour.isActive,
      locationIds: locationIds !== undefined ? locationIds : result.oldValues.locationIds,
      imageCount: images?.length !== undefined ? images.length : result.oldValues.imageCount,
    };

    await AuditLogger.logTourUpdated(
      session.user.id!,
      id,
      result.oldValues,
      newValues
    );

    // Log admin action
    logHelpers.business('tour_updated', {
      tourId: id,
      adminId: session.user.id,
      title: title || result.updatedTour.title,
      changes: Object.keys(validationResult.data),
    });

    // Prepare response
    const response = {
      id: result.updatedTour.id,
      slug: result.updatedTour.slug,
      title: result.updatedTour.title,
      message: `Tour "${result.updatedTour.title}" updated successfully`,
    };

    const duration = Date.now() - startTime;
    logHelpers.apiResponse('PUT', `/api/admin/tours/${id}`, 200, duration);

    return NextResponse.json(response, {
      headers: rateLimitResult.headers
    });

  } catch (error) {
    const duration = Date.now() - startTime;

    // Handle specific business logic errors
    if (error instanceof Error) {
      switch (error.message) {
        case 'TOUR_NOT_FOUND':
          logHelpers.apiResponse('PUT', `/api/admin/tours/${id}`, 404, duration);
          return NextResponse.json(
            {
              error: 'Tour not found',
              message: 'The specified tour does not exist',
            },
            { status: 404 }
          );

        case 'SLUG_EXISTS':
          logHelpers.apiResponse('PUT', `/api/admin/tours/${id}`, 409, duration);
          return NextResponse.json(
            {
              error: 'Tour title already exists',
              message: 'A tour with this title already exists',
            },
            { status: 409 }
          );

        case 'INVALID_LOCATIONS':
          logHelpers.apiResponse('PUT', `/api/admin/tours/${id}`, 400, duration);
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
      endpoint: `/api/admin/tours/${id}`,
      method: 'PUT',
      tourId: id,
      body,
    });
    logHelpers.apiResponse('PUT', `/api/admin/tours/${id}`, 500, duration);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to update tour. Please try again.',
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
      logHelpers.apiResponse('DELETE', `/api/admin/tours/${id}`, 401, Date.now() - startTime);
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

    // Validate tour ID
    if (!id || typeof id !== 'string') {
      logHelpers.apiResponse('DELETE', `/api/admin/tours/${id}`, 400, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Invalid tour ID',
          message: 'Tour ID is required and must be a valid string',
        },
        { status: 400 }
      );
    }

    // Start a database transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Check if tour exists
      const tour = await tx.tour.findUnique({
        where: { id },
        include: {
          bookings: {
            where: {
              status: { in: ['PENDING', 'CONFIRMED'] },
            },
          },
        },
      });

      if (!tour) {
        throw new Error('TOUR_NOT_FOUND');
      }

      // 2. Check if tour has active bookings
      if (tour.bookings.length > 0) {
        throw new Error('TOUR_HAS_BOOKINGS');
      }

      // Store tour data for audit log
      const tourData = {
        title: tour.title,
        slug: tour.slug,
        summary: tour.summary,
        basePrice: Number(tour.basePrice),
        currency: tour.currency,
        durationDays: tour.durationDays,
        isActive: tour.isActive,
      };

      // 3. Delete related data in correct order
      await tx.image.deleteMany({
        where: { tourId: id },
      });

      await tx.tourLocation.deleteMany({
        where: { tourId: id },
      });

      await tx.departure.deleteMany({
        where: { tourId: id },
      });

      await tx.booking.deleteMany({
        where: { tourId: id },
      });

      // 4. Delete the tour
      await tx.tour.delete({
        where: { id },
      });

      return { tour, tourData };
    });

    // Create audit log entry using standardized service
    await AuditLogger.logTourDeleted(
      session.user.id!,
      id,
      result.tourData
    );

    // Log admin action
    logHelpers.business('tour_deleted', {
      tourId: id,
      adminId: session.user.id,
      title: result.tour.title,
    });

    // Prepare response
    const response = {
      id: result.tour.id,
      title: result.tour.title,
      message: `Tour "${result.tour.title}" deleted successfully`,
    };

    const duration = Date.now() - startTime;
    logHelpers.apiResponse('DELETE', `/api/admin/tours/${id}`, 200, duration);

    return NextResponse.json(response, {
      headers: rateLimitResult.headers
    });

  } catch (error) {
    const duration = Date.now() - startTime;

    // Handle specific business logic errors
    if (error instanceof Error) {
      switch (error.message) {
        case 'TOUR_NOT_FOUND':
          logHelpers.apiResponse('DELETE', `/api/admin/tours/${id}`, 404, duration);
          return NextResponse.json(
            {
              error: 'Tour not found',
              message: 'The specified tour does not exist',
            },
            { status: 404 }
          );

        case 'TOUR_HAS_BOOKINGS':
          logHelpers.apiResponse('DELETE', `/api/admin/tours/${id}`, 409, duration);
          return NextResponse.json(
            {
              error: 'Cannot delete tour',
              message: 'Tour has active bookings and cannot be deleted',
            },
            { status: 409 }
          );
      }
    }

    // Log unexpected errors
    logHelpers.error(error as Error, {
      endpoint: `/api/admin/tours/${id}`,
      method: 'DELETE',
      tourId: id,
    });
    logHelpers.apiResponse('DELETE', `/api/admin/tours/${id}`, 500, duration);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to delete tour. Please try again.',
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}