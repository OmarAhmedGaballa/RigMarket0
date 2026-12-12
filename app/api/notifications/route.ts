import { getCurrentUser } from '@/lib/session'
import { ensurePaymentReminders, unreadCount } from '@/lib/notifications'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return Response.json({ unread: 0 }, { status: 401 })
  await ensurePaymentReminders(user.id)
  return Response.json({ unread: await unreadCount(user.id) }, { headers: { 'Cache-Control': 'no-store' } })
}
