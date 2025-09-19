const createNextIntlPlugin = require('next-intl/plugin');

const withNextIntl = createNextIntlPlugin('./src/lib/i18n.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      allowedOrigins: ['localhost:3000'],
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '9000',
        pathname: '/tour-media/**',
      },
      {
        protocol: 'https',
        hostname: 'minio.travelgo.com',
        pathname: '/tour-media/**',
      },
    ],
  },
  // Enable static exports for ISR
  output: 'standalone',
  // Configure for i18n
  async rewrites() {
    return [
      // Rewrite routes for default locale (Vietnamese)
      {
        source: '/',
        destination: '/',
      },
      {
        source: '/tours',
        destination: '/tours',
      },
      {
        source: '/tours/:slug',
        destination: '/tours/:slug',
      },
      {
        source: '/admin/:path*',
        destination: '/admin/:path*',
      },
      // English routes
      {
        source: '/en',
        destination: '/?locale=en',
      },
      {
        source: '/en/tours',
        destination: '/tours?locale=en',
      },
      {
        source: '/en/tours/:slug',
        destination: '/tours/:slug?locale=en',
      },
    ];
  },
};

module.exports = withNextIntl(nextConfig);