/** @type {import('next').NextConfig} */
import withPWAInit from '@ducanh2912/next-pwa';

// @ducanh2912/next-pwa is the maintained fork of next-pwa (which depends on
// an old, vulnerable Workbox). skipWaiting/clientsClaim default to true and
// Next's build manifests are excluded from precaching by default.
const withPWA = withPWAInit({
  dest: 'public',
  register: true,
  disable: process.env.NODE_ENV === 'development',
  sw: 'service-worker.js',
  workboxOptions: {
    importScripts: ['/push-sw.js', '/sync-sw.js'],
  },
});

const nextConfig = {
  output: 'standalone',
  eslint: {
    ignoreDuringBuilds: true,
  },
  // basePath and assetPrefix are only needed for production deployment behind nginx
  // Comment these out for local development
  // basePath: '/b2b',
  // assetPrefix: '/b2b',

  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'plus.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: '*.unsplash.com',
      },
    ],
  },
  async rewrites() {
    const apiUrl = process.env.API_URL || 'http://localhost:8080';
    console.log('Next.js Rewrites using API_URL:', apiUrl);
    return [
      {
        source: '/api/:path*',
        destination: `${apiUrl}/api/:path*`,
      },
    ];
  },
};

export default withPWA(nextConfig);
