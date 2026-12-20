import type { Metadata } from 'next'
import Link from 'next/link'
import { CATEGORIES, CATEGORY_GROUPS, CONDITIONS, categoryName, getCategory, groupName } from '@/lib/categories'
import { MAX_PRICE } from '@/lib/config'
import { getApprovedListings, type ListingSort } from '@/lib/queries'
import { getI18n } from '@/lib/i18n/server'
import { ListingCard } from '@/components/listing-card'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type SearchParams = { category?: string; q?: string; min?: string; max?: string; condition?: string; sort?: string }

const SORTS: ListingSort[] = ['newest', 'price-asc', 'price-desc']

const selectClass =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 [&>option]:bg-card'
const inputClass =
  'h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'

function parsePrice(raw?: string) {
  if (!raw) return undefined
  const n = Number(raw.replace(/[^0-9]/g, ''))
  return Number.isInteger(n) && n >= 0 && n <= MAX_PRICE ? n : undefined
}

function parseFilters(sp: SearchParams) {
  const category = sp.category && getCategory(sp.category) ? sp.category : undefined
  const q = sp.q?.trim().slice(0, 80) || undefined
  const minPrice = parsePrice(sp.min)
  const maxPrice = parsePrice(sp.max)
  const condition = CONDITIONS.some((c) => c.value === sp.condition) ? sp.condition : undefined
  const sort = SORTS.includes(sp.sort as ListingSort) ? (sp.sort as ListingSort) : 'newest'
  return { category, q, minPrice, maxPrice, condition, sort }
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const [{ t, locale }, sp] = await Promise.all([getI18n(), searchParams])
  const f = parseFilters(sp)
  const current = f.category ? getCategory(f.category) : undefined
  const filtered = !!(f.q || f.minPrice !== undefined || f.maxPrice !== undefined || f.condition || f.sort !== 'newest')
  const title = current ? `${categoryName(current, locale)} — RigMarket` : t('meta.browse')
  return {
    title,
    description: t('meta.description'),
    alternates: { canonical: current ? `/listings?category=${current.slug}` : '/listings' },
    // Search / filter / sort combinations are not worth indexing separately.
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
    openGraph: { title, description: t('meta.description'), images: [{ url: current?.image ?? '/images/hero.webp' }] },
  }
}

export default async function ListingsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [{ t, locale }, sp] = await Promise.all([getI18n(), searchParams])
  const { category, q, minPrice, maxPrice, condition, sort } = parseFilters(sp)
  const items = await getApprovedListings({ category, q, minPrice, maxPrice, condition, sort })
  const current = category ? getCategory(category) : undefined
  const hasFilters = minPrice !== undefined || maxPrice !== undefined || !!condition || sort !== 'newest'

  // Category links keep the search text and the filters the visitor already chose.
  const linkFor = (slug?: string) => {
    const params = new URLSearchParams()
    if (slug) params.set('category', slug)
    if (q) params.set('q', q)
    if (minPrice !== undefined) params.set('min', String(minPrice))
    if (maxPrice !== undefined) params.set('max', String(maxPrice))
    if (condition) params.set('condition', condition)
    if (sort !== 'newest') params.set('sort', sort)
    const s = params.toString()
    return s ? `/listings?${s}` : '/listings'
  }
  const clearHref = (() => {
    const params = new URLSearchParams()
    if (category) params.set('category', category)
    if (q) params.set('q', q)
    const s = params.toString()
    return s ? `/listings?${s}` : '/listings'
  })()

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 md:flex-row md:px-6">
      <aside className="md:w-60 md:shrink-0" aria-label={t('listings.categories')}>
        <nav className="flex gap-2 overflow-x-auto pb-2 md:flex-col md:gap-5 md:overflow-visible">
          <Link
            href={linkFor()}
            className={cn(
              'shrink-0 rounded-md px-3 py-1.5 text-sm md:px-2',
              !category ? 'bg-accent font-medium text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t('listings.all')}
          </Link>
          {CATEGORY_GROUPS.map((group) => (
            <div key={group} className="contents md:block">
              <p className="hidden px-2 pb-1 text-xs font-medium text-muted-foreground md:block">
                {groupName(group, locale)}
              </p>
              <ul className="contents md:flex md:flex-col md:gap-0.5">
                {CATEGORIES.filter((c) => c.group === group).map((c) => (
                  <li key={c.slug} className="shrink-0">
                    <Link
                      href={linkFor(c.slug)}
                      aria-current={category === c.slug ? 'page' : undefined}
                      className={cn(
                        'block rounded-md px-3 py-1.5 text-sm md:px-2',
                        category === c.slug
                          ? 'bg-accent font-medium text-foreground'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {categoryName(c, locale)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      <section className="flex-1">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {current ? categoryName(current, locale) : t('listings.allListings')}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t(items.length === 1 ? 'listings.result.one' : 'listings.result.other', { n: items.length })}
            {q ? ` ${t('listings.resultsFor', { q })}` : ''}
          </p>
        </div>

        {/* Plain GET form: works without JavaScript and every result page has a shareable link. */}
        <form method="get" action="/listings" className="mt-5 grid grid-cols-2 gap-3 rounded-xl border bg-card p-4 sm:grid-cols-3 lg:grid-cols-6 lg:items-end">
          {category && <input type="hidden" name="category" value={category} />}
          {q && <input type="hidden" name="q" value={q} />}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-min" className="text-xs text-muted-foreground">{t('filter.minPrice')}</label>
            <input id="f-min" name="min" type="number" inputMode="numeric" min={0} max={MAX_PRICE} defaultValue={minPrice} placeholder="0" className={inputClass} dir="ltr" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-max" className="text-xs text-muted-foreground">{t('filter.maxPrice')}</label>
            <input id="f-max" name="max" type="number" inputMode="numeric" min={0} max={MAX_PRICE} defaultValue={maxPrice} className={inputClass} dir="ltr" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-cond" className="text-xs text-muted-foreground">{t('filter.condition')}</label>
            <select id="f-cond" name="condition" defaultValue={condition ?? ''} className={selectClass}>
              <option value="">{t('filter.anyCondition')}</option>
              {CONDITIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {locale === 'ar' ? c.labelAr : c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-sort" className="text-xs text-muted-foreground">{t('filter.sort')}</label>
            <select id="f-sort" name="sort" defaultValue={sort} className={selectClass}>
              <option value="newest">{t('sort.newest')}</option>
              <option value="price-asc">{t('sort.priceAsc')}</option>
              <option value="price-desc">{t('sort.priceDesc')}</option>
            </select>
          </div>
          <button type="submit" className={cn(buttonVariants(), 'col-span-1')}>
            {t('filter.apply')}
          </button>
          {hasFilters ? (
            <Link href={clearHref} className={cn(buttonVariants({ variant: 'outline' }), 'col-span-1')}>
              {t('filter.clear')}
            </Link>
          ) : (
            <span aria-hidden="true" />
          )}
        </form>

        {items.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed p-10 text-center text-muted-foreground">
            {t('listings.empty')}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
