import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Private or useless-for-search pages. /api/images stays open so product photos can appear in image search.
        disallow: [
          '/admin',
          '/api/auth',
          '/api/notifications',
          '/cart',
          '/checkout',
          '/dashboard',
          '/orders',
          '/notifications',
          '/sell',
          '/sign-in',
          '/sign-up',
        ],
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  }
}
