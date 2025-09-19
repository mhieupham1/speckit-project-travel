import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/tours',
          '/tours/*',
        ],
        disallow: [
          '/admin/*',
          '/api/*',
          '/_next/*',
          '/private/*',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: [
          '/',
          '/tours',
          '/tours/*',
        ],
        disallow: [
          '/admin/*',
          '/api/*',
          '/_next/*',
          '/private/*',
        ],
      },
      {
        userAgent: 'Bingbot',
        allow: [
          '/',
          '/tours',
          '/tours/*',
        ],
        disallow: [
          '/admin/*',
          '/api/*',
          '/_next/*',
          '/private/*',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}