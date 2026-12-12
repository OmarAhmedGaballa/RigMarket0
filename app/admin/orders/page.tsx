import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/session'
import { getOrdersForAdmin } from '@/lib/queries'
import { getI18n } from '@/lib/i18n/server'
import { AdminNav } from '@/components/admin-nav'
import { AdminOrderCard } from '@/components/admin-order-card'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return { title: t('meta.admin') }
}

export default async function AdminOrdersPage() {
  await requireAdmin()
  const [{ t }, orders] = await Promise.all([getI18n(), getOrdersForAdmin()])

  const cutoff = Date.now() - 24 * 60 * 60 * 1000
  const stale = new Set(
    orders
      .filter(
        (o) =>
          (o.paymentProofImageId || o.paymentReference) &&
          o.paymentStatus === 'unpaid' &&
          o.status !== 'cancelled' &&
          o.createdAt.getTime() < cutoff,
      )
      .map((o) => o.id),
  )

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t('ao.title')}</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">{t('ao.subtitle')}</p>
      <AdminNav active="orders" />
      {stale.size > 0 && (
        <div role="alert" className="mb-4 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm">
          <p className="font-medium">{t('ao.stale', { n: stale.size })}</p>
          <p className="mt-2 flex flex-wrap gap-3" dir="ltr">
            {[...stale].map((id) => (
              <a key={id} href={`#order-${id}`} className="font-mono underline">
                #{id}
              </a>
            ))}
          </p>
        </div>
      )}
      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">{t('ao.empty')}</div>
      ) : (
        <ul className="flex flex-col gap-4">
          {orders.map((o) => {
            const { items, ...order } = o
            return (
              <li key={order.id}>
                <AdminOrderCard order={order} items={items} stale={stale.has(order.id)} />
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
