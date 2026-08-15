import type { NextConfig } from 'next'

if (process.env.NODE_ENV === 'development') {
  import("@opennextjs/cloudflare").then(m => m.initOpenNextCloudflareForDev())
}

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sitedz.com',
      },
      {
        protocol: 'https',
        hostname: 'pub-6f95df2287c74e40a3e0d525950d723c.r2.dev',
      },
    ],
  },
  async redirects() {
    return [
      // Tool was renamed yalidine → ticket (now multi-provider).
      // Preserve any inbound links / indexed URLs with 301s.
      { source: '/yalidine', destination: '/ticket', permanent: true },
      { source: '/yalidine/:path*', destination: '/ticket/:path*', permanent: true },
    ]
  },
}

export default nextConfig
