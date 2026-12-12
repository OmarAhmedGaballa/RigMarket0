import 'server-only'
import { and, count, desc, eq, isNotNull, isNull, lt, ne, or } from 'drizzle-orm'
import { db } from '@/lib/db'
import { notifications, orders } from '@/lib/db/schema'

/**
 * Creates today's payment reminder (at most one per order per day). Runs when the user is on the site,
 * so no cron job is needed. Never for cash on delivery, or for a screenshot still waiting for review.
 */
export async function ensurePaymentReminders(userId: string) {
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const due = await db
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(
        eq(orders.userId, userId),
        eq(orders.paymentStatus, 'unpaid'),
        ne(orders.status, 'cancelled'),
        ne(orders.paymentMethodCode, 'cod'),
        or(
          and(isNull(orders.paymentProofImageId), isNull(orders.paymentReference)),
          and(isNotNull(orders.paymentRejectReason), lt(orders.updatedAt, dayAgo)),
        ),
      ),
    )
  if (due.length === 0) return
  const day = new Date().toISOString().slice(0, 10)
  await db
    .insert(notifications)
    .values(due.map((o) => ({ userId, kind: 'pay', orderId: o.id, dedupeKey: `pay:${o.id}:${day}` })))
    .onConflictDoNothing()
}

export async function unreadCount(userId: string) {
  const [row] = await db
    .select({ n: count() })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
  return row.n
}

export function listNotifications(userId: string) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt), desc(notifications.id))
    .limit(50)
}
