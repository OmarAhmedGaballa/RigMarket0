import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft, MapPin, User } from 'lucide-react'
import { getListingWithSeller } from '@/lib/queries'
import { getCurrentUser } from '@/lib/session'
import { categoryName, conditionLabel, getCategory } from '@/lib/categories'
import { formatPrice } from '@/lib/i18n'
import { getI18n } from '@/lib/i18n/server'
import { resolveImage } from '@/lib/listing-image'
import { siteUrl } from '@/lib/site'
import { CURRENCY } from '@/lib/config'
import { ListingImage } from '@/components/listing-image'
import { StatusBadge } from '@/components/status-badge'
import { AddToCartButton } from '@/components/add-to-cart-button'
import { buttonVariants } from '@/components/ui/button'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const numericId = Number(id)
  if (!Number.isInteger(numericId)) return {}
  const row = await getListingWithSeller(numericId)
  if (!row || row.listing.status !== 'approved') return { robots: { index: false, follow: false } }
  const l = row.listing
  const description = l.description.replace(/\s+/g, ' ').trim().slice(0, 160)
  const image = resolveImage(l)
  return {
    title: `${l.title} — RigMarket`,
    description,
    alternates: { canonical: `/listings/${l.id}` },
    openGraph: { type: 'website', title: l.title, description, url: `/listings/${l.id}`, images: [{ url: image }] },
    twitter: { card: 'summary_large_image', title: l.title, description, images: [image] },
  }
}

const SCHEMA_CONDITION: Record<string, string> = {
  new: 'https://schema.org/NewCondition',
  'like-new': 'https://schema.org/UsedCondition',
  used: 'https://schema.org/UsedCondition',
  'for-parts': 'https://schema.org/DamagedCondition',
}

export default async function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const numericId = Number(id)
  if (!Number.isInteger(numericId)) notFound()

  const [row, viewer, { t, locale }] = await Promise.all([getListingWithSeller(numericId), getCurrentUser(), getI18n()])
  if (!row) notFound()
  const { listing, sellerName } = row

  const canSeeUnpublished = viewer && (viewer.role === 'admin' || viewer.id === listing.userId)
  if (listing.status !== 'approved' && !canSeeUnpublished) notFound()

  const category = getCategory(listing.category)
  const purchasable = listing.status === 'approved'
  const soldOut = listing.stock <= 0
  const cartItem = {
    id: listing.id,
    title: listing.title,
    price: listing.price,
    stock: listing.stock,
    image: resolveImage(listing),
  }

  const abs = (u: string) => (u.startsWith('http') ? u : `${siteUrl()}${u}`)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: listing.title,
    description: listing.description.slice(0, 500),
    image: abs(resolveImage(listing)),
    ...(listing.brand ? { brand: { '@type': 'Brand', name: listing.brand } } : {}),
    itemCondition: SCHEMA_CONDITION[listing.condition] ?? SCHEMA_CONDITION.used,
    offers: {
      '@type': 'Offer',
      url: `${siteUrl()}/listings/${listing.id}`,
      priceCurrency: CURRENCY,
      price: listing.price,
      availability: soldOut ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
    },
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
      {purchasable && (
        <script
          type="application/ld+json"
          // "<" is escaped so the data can never close the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      )}
      <Link
        href={category ? `/listings?category=${category.slug}` : '/listings'}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
        {category ? categoryName(category, locale) : t('listings.allListings')}
      </Link>

      <div className="mt-6 grid gap-8 md:grid-cols-2">
        <div className="overflow-hidden rounded-xl border bg-muted">
          <ListingImage listing={listing} className="aspect-square size-full object-cover" />
        </div>

        <div className="flex flex-col gap-5">
          {listing.status !== 'approved' && (
            <div className="flex items-center gap-2">
              <StatusBadge status={listing.status} />
              <span className="text-xs text-muted-foreground">{t('detail.onlyYou')}</span>
            </div>
          )}
          <div>
            <p className="text-sm text-muted-foreground">
              {[listing.brand, conditionLabel(listing.condition, locale)].filter(Boolean).join(' · ')}
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-balance">{listing.title}</h1>
          </div>
          <p className="flex flex-wrap items-baseline gap-3">
            <span className="font-mono text-3xl font-semibold text-primary">{formatPrice(listing.price, locale)}</span>
            {listing.originalPrice !== null && listing.originalPrice > listing.price && (
              <>
                <span className="font-mono text-lg text-muted-foreground line-through">{formatPrice(listing.originalPrice, locale)}</span>
                <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                  -{Math.round((1 - listing.price / listing.originalPrice) * 100)}%
                </span>
              </>
            )}
          </p>

          {purchasable && (
            <div className="flex flex-col gap-3">
              <p className={soldOut ? 'text-sm font-medium text-destructive' : 'text-sm text-success'}>
                {soldOut ? t('detail.soldOut') : t('detail.inStock', { n: listing.stock })}
              </p>
              <div className="flex flex-wrap gap-3">
                <AddToCartButton item={cartItem} buyNow size="lg" />
                <AddToCartButton item={cartItem} size="lg" />
              </div>
            </div>
          )}

          {/* The seller's phone number is deliberately not part of this page's data. */}
          <dl className="grid gap-3 rounded-xl border bg-card p-4 text-sm">
            <div className="flex items-center gap-2">
              <User className="size-4 text-muted-foreground" aria-hidden="true" />
              <dt className="sr-only">{t('detail.seller')}</dt>
              <dd>{sellerName ?? t('detail.seller')}</dd>
            </div>
            {listing.location && (
              <div className="flex items-center gap-2">
                <MapPin className="size-4 text-muted-foreground" aria-hidden="true" />
                <dt className="sr-only">{t('detail.location')}</dt>
                <dd>{listing.location}</dd>
              </div>
            )}
          </dl>

          <div>
            <h2 className="font-medium">{t('detail.description')}</h2>
            <p className="mt-2 leading-relaxed whitespace-pre-line text-muted-foreground">{listing.description}</p>
          </div>

          {canSeeUnpublished && viewer?.role === 'admin' && (
            <Link href={`/admin/listings/${listing.id}/edit`} className={buttonVariants({ variant: 'outline', className: 'self-start' })}>
              {t('admin.edit')}
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
