'use client'

import { MessageCircle, Phone } from 'lucide-react'
import type { Order, OrderItem } from '@/lib/db/schema'
import { ORDER_STATUSES, PAYMENT_STATUSES } from '@/lib/db/schema'
import { adminUpdateOrder, rejectPaymentProof } from '@/app/actions/orders'
import { useFormAction } from '@/lib/use-form-action'
import { whatsappTo } from '@/lib/config'
import { useI18n } from '@/components/i18n-provider'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/status-badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const selectClass =
  'h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30 [&>option]:bg-card'

type Props = {
  order: Order
  items: { item: OrderItem; sellerName: string | null; sellerPhone: string | null }[]
  /** Wallet order whose payment is still unconfirmed after 24 hours. */
  stale?: boolean
}

export function AdminOrderCard({ order, items, stale }: Props) {
  const { t, price, date } = useI18n()
  const { state, onSubmit, pending } = useFormAction(adminUpdateOrder)
  const cancelled = order.status === 'cancelled'
  const reject = useFormAction(rejectPaymentProof)

  return (
    <article
      id={`order-${order.id}`}
      className={`flex scroll-mt-24 flex-col gap-4 rounded-xl border bg-card p-4 ${stale ? 'border-warning' : ''}`}
    >
      {stale && <p className="text-sm font-medium text-warning">{t('ao.staleBadge')}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-medium">{t('orders.number', { id: order.id })}</h2>
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
        <div className="text-end">
          <p className="font-mono text-lg font-semibold text-primary">{price(order.total)}</p>
          <p className="text-xs text-muted-foreground">{date(order.createdAt)}</p>
        </div>
      </div>

      <div className="grid gap-3 rounded-lg bg-muted/60 p-3 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">{t('ao.buyer')}</p>
          <p className="font-medium">{order.fullName}</p>
          <bdi dir="ltr" className="font-mono text-xs select-all">
            {order.phone}
          </bdi>
          <a
            href={whatsappTo(order.phone, t('ao.wa.msgBuyer', { name: order.fullName, id: order.id }))}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: 'outline', size: 'sm', className: 'mt-2 gap-1.5 text-[#128C7E]' })}
          >
            <MessageCircle aria-hidden="true" />
            {t('ao.wa.buyer')}
          </a>
          <p className="mt-1 text-muted-foreground">
            {order.city}, {order.address}
          </p>
          {order.notes && <p className="mt-1 text-xs text-muted-foreground">“{order.notes}”</p>}
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{t('orders.payment')}</p>
          <p className="font-medium">{order.paymentMethodName}</p>
          {order.paymentProofImageId && (
            <a href={`/api/images/${order.paymentProofImageId}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block">
              <span className="mb-1 block text-muted-foreground underline">{t('orders.proof')}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/images/${order.paymentProofImageId}`} alt={t('orders.proof')} className="h-32 w-24 rounded-lg border object-cover" />
            </a>
          )}
          {order.paymentReference && (
            <p className="text-muted-foreground">
              {t('orders.reference')}: <bdi dir="ltr" className="font-mono select-all">{order.paymentReference}</bdi>
            </p>
          )}
        </div>
      </div>

      <ul className="flex flex-col gap-3">
        {items.map(({ item, sellerName, sellerPhone }) => (
          <li key={item.id} className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.imageUrl || '/images/cat-motherboards.webp'} alt="" className="size-12 shrink-0 rounded-lg border object-cover" />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 text-sm font-medium">{item.title}</p>
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span>{t('orders.qty', { n: item.quantity })}</span>
                <span>· {t('ao.sellerPhone')}: {sellerName ?? t('ao.deleted')}</span>
                {sellerPhone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="size-3" aria-hidden="true" />
                    <bdi dir="ltr" className="font-mono select-all">{sellerPhone}</bdi>
                    <a
                      href={whatsappTo(sellerPhone, t('ao.wa.msgSeller', { name: sellerName ?? '', id: order.id, item: item.title }))}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t('ao.wa.seller')}
                      title={t('ao.wa.seller')}
                      className="inline-flex items-center text-[#128C7E] hover:underline"
                    >
                      <MessageCircle className="size-3.5" aria-hidden="true" />
                    </a>
                  </span>
                )}
              </p>
            </div>
            <p className="shrink-0 font-mono text-sm">{price(item.price * item.quantity)}</p>
          </li>
        ))}
      </ul>

      {order.paymentProofImageId && order.paymentStatus === 'unpaid' && !cancelled && (
        <div className="border-t pt-4 text-sm">
          {order.paymentRejectReason ? (
            <p className="text-warning">{t('ao.waitingBuyer', { reason: order.paymentRejectReason })}</p>
          ) : (
            <form onSubmit={reject.onSubmit} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={order.id} />
              <input type="hidden" name="proofId" value={order.paymentProofImageId} />
              <Input
                name="reason"
                required
                minLength={2}
                maxLength={200}
                dir="auto"
                aria-label={t('ao.rejectReason')}
                placeholder={t('ao.rejectReason')}
                className="min-w-0 flex-1 sm:max-w-sm"
              />
              <Button type="submit" variant="outline" disabled={reject.pending}>
                {t('ao.reject')}
              </Button>
              {reject.state?.error && (
                <p role="alert" className="w-full text-destructive">
                  {reject.state.error}
                </p>
              )}
            </form>
          )}
        </div>
      )}

      <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3 border-t pt-4">
        <input type="hidden" name="id" value={order.id} />
        <div className="flex min-w-40 flex-col gap-1.5">
          <Label htmlFor={`os-${order.id}`}>{t('orders.status')}</Label>
          <select id={`os-${order.id}`} name="status" defaultValue={order.status} disabled={cancelled} className={selectClass}>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status.order.${s}`)}
              </option>
            ))}
          </select>
          {cancelled && <input type="hidden" name="status" value="cancelled" />}
        </div>
        <div className="flex min-w-40 flex-col gap-1.5">
          <Label htmlFor={`ps-${order.id}`}>{t('orders.paymentStatus')}</Label>
          <select id={`ps-${order.id}`} name="paymentStatus" defaultValue={order.paymentStatus} className={selectClass}>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status.pay.${s}`)}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" disabled={pending || cancelled}>
          {pending ? t('ao.saving') : t('ao.save')}
        </Button>
        {state?.error && (
          <p role="alert" className="w-full text-sm text-destructive">
            {state.error}
          </p>
        )}
        {state?.success && (
          <p role="status" className="w-full text-sm text-success">
            {state.success}
          </p>
        )}
      </form>
    </article>
  )
}
