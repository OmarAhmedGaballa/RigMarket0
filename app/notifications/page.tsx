import Link from 'next/link'
import { requireUser } from '@/lib/session'
import { ensurePaymentReminders, listNotifications } from '@/lib/notifications'
import { formatDate } from '@/lib/i18n'
import { getI18n } from '@/lib/i18n/server'
import type { MessageKey } from '@/lib/i18n/dictionaries'
import { MarkRead } from '@/components/mark-read'

export default async function NotificationsPage() {
  const [user, { t, locale }] = await Promise.all([requireUser(), getI18n()])
  await ensurePaymentReminders(user.id)
  const rows = await listNotifications(user.id)

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 md:px-6">
      <MarkRead />
      <h1 className="text-2xl font-semibold tracking-tight">{t('nt.title')}</h1>
      {rows.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed p-10 text-center text-muted-foreground">{t('nt.empty')}</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {rows.map((n) => (
            <li key={n.id} className={`rounded-xl border p-4 text-sm ${n.readAt ? 'bg-card' : 'border-primary/50 bg-primary/5'}`}>
              {n.kind === 'pay' && <p className="font-medium">{t('nt.pay', { id: n.orderId ?? '' })}</p>}
              {n.kind === 'rejected' && <p className="font-medium">{t('nt.rejected', { id: n.orderId ?? '' })}</p>}
              {n.kind === 'status' && (
                <p className="font-medium">{t('nt.status', { id: n.orderId ?? '', status: t(`status.order.${n.body}` as MessageKey) })}</p>
              )}
              {n.body && n.kind !== 'status' && (
                <p className="whitespace-pre-line" dir="auto">
                  {n.body}
                </p>
              )}
              <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                <span>{formatDate(n.createdAt, locale)}</span>
                {n.orderId && (
                  <Link href={`/orders/${n.orderId}`} className="text-primary underline">
                    {t('nt.openOrder')}
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
