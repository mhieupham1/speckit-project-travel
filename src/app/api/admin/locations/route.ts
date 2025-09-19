import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { logHelpers } from '@/lib/logger';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  const startTime = Date.now();

  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'ADMIN') {
      logHelpers.apiResponse('GET', '/api/admin/locations', 401, Date.now() - startTime);
      return NextResponse.json(
        {
          error: 'Unauthorized',
          message: 'Admin access required',
        },
        { status: 401 }
      );
    }

    // Get all locations
    const locations = await prisma.location.findMany({
      orderBy: { name: 'asc' },
    });

    const response = {
      locations: locations.map(location => ({
        id: location.id,
        name: location.name,
        country: location.country,
        slug: location.slug,
      })),
    };

    const duration = Date.now() - startTime;
    logHelpers.apiResponse('GET', '/api/admin/locations', 200, duration);

    return NextResponse.json(response);

  } catch (error) {
    const duration = Date.now() - startTime;
    logHelpers.error(error as Error, {
      endpoint: '/api/admin/locations',
      method: 'GET',
    });
    logHelpers.apiResponse('GET', '/api/admin/locations', 500, duration);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'Failed to fetch locations',
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}