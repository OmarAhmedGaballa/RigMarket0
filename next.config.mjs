/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    // Resize + convert to AVIF/WebP on the server so phones download much smaller pictures.
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  experimental: {
    // Photos are uploaded through server actions (client compresses them first).
    serverActions: { bodySizeLimit: '5mb' },
  },
}

export default nextConfig
