import { MetadataRoute } from 'next';

interface Tour {
  slug: string;
  updatedAt: string;
}

interface Location {
  slug: string;
}

async function getTours(): Promise<Tour[]> {
  try {
    const response = await fetch(
      `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/tours?limit=1000`,
      {
        next: { revalidate: 3600 }, // Revalidate every hour
      }
    );

    if (!response.ok) {
      console.error('Failed to fetch tours for sitemap');
      return [];
    }

    const data = await response.json();
    return data.tours.map((tour: any) => ({
      slug: tour.slug,
      updatedAt: tour.updatedAt || new Date().toISOString(),
    }));
  } catch (error) {
    console.error('Error fetching tours for sitemap:', error);
    return [];
  }
}

async function getLocations(): Promise<Location[]> {
  try {
    const response = await fetch(
      `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/admin/locations`,
      {
        next: { revalidate: 3600 }, // Revalidate every hour
      }
    );

    if (!response.ok) {
      console.error('Failed to fetch locations for sitemap');
      return [];
    }

    const data = await response.json();
    return data.locations.map((location: any) => ({
      slug: location.slug,
    }));
  } catch (error) {
    console.error('Error fetching locations for sitemap:', error);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const currentDate = new Date().toISOString();

  // Get dynamic data
  const [tours, locations] = await Promise.all([
    getTours(),
    getLocations(),
  ]);

  // Static routes with high priority
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/tours`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
  ];

  // Tour detail pages
  const tourRoutes: MetadataRoute.Sitemap = tours.map((tour) => ({
    url: `${baseUrl}/tours/${tour.slug}`,
    lastModified: tour.updatedAt,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  // Tour listing pages filtered by location
  const locationRoutes: MetadataRoute.Sitemap = locations.map((location) => ({
    url: `${baseUrl}/tours?location=${location.slug}`,
    lastModified: currentDate,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  // Admin routes (lower priority, private)
  const adminRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/admin/login`,
      lastModified: currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.3,
    },
  ];

  return [
    ...staticRoutes,
    ...tourRoutes,
    ...locationRoutes,
    ...adminRoutes,
  ];
}