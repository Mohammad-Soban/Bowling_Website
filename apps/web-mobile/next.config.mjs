/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    '@repo/bowling-engine',
    '@repo/shared-types',
    '@repo/shared-validators',
    '@repo/ui-kit',
  ],
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ]
  },
}

export default nextConfig
