const upstreamOrigin = process.env.YEMEKHANE_ORIGIN
const proxyImagePattern = upstreamOrigin
  ? [
      {
        protocol: new URL(upstreamOrigin).protocol.replace(':', ''),
        hostname: new URL(upstreamOrigin).hostname,
        pathname: '/yemekler/**',
      },
    ]
  : []

const nextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Vary', value: 'Accept' },
        ],
      },
      {
        source: '/',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, must-revalidate',
          },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      ...proxyImagePattern,
      {
        protocol: 'https',
        hostname: 'yemekhane.cu.edu.tr',
        pathname: '/yemekler/**',
      },
      {
        protocol: 'https',
        hostname: 'yemekhaneyonetim.cu.edu.tr',
        pathname: '/static/yemekler/**',
      },
      {
        protocol: 'https',
        hostname: 'r2-bucket.cukurova.app',
        pathname: '/**',
      },
    ],
  },
}

export default nextConfig
