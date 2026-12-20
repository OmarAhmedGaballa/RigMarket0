import type { MetadataRoute } from 'next'
import { CATEGORIES } from '@/lib/categories'
import { getSitemapListings } from '@/lib/queries'
import { siteUrl } from '@/lib/site'

// Rebuilt at most once an hour.
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const now = new Date()
  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/listings`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    ...CATEGORIES.map((c) => ({
      url: `${base}/listings?category=${c.slug}`,
      lastModified: now,
      changeFrequency: 'daily' as const,
      priority: 0.7,
    })),
    { url: `${base}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${base}/terms`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${base}/data-deletion`, changeFrequency: 'yearly', priority: 0.2 },
  ]

  try {
    const rows = await getSitemapListings()
    return [
      ...pages,
      ...rows.map((r) => ({
        url: `${base}/listings/${r.id}`,
        lastModified: r.updatedAt,
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      })),
    ]
  } catch {
    // Database not reachable (for example while building): still serve the fixed pages.
    return pages
  }
}
