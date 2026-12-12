import { asc } from 'drizzle-orm'
import { db } from '@/lib/db'
import { user } from '@/lib/db/schema'
import { requireAdmin } from '@/lib/session'
import { getI18n } from '@/lib/i18n/server'
import { AdminNav } from '@/components/admin-nav'
import { NotifyForm } from '@/components/notify-form'

export default async function AdminNotificationsPage() {
  await requireAdmin()
  const { t } = await getI18n()
  const people = await db.select({ id: user.id, name: user.name, email: user.email }).from(user).orderBy(asc(user.name))

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-6">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">{t('nt.adminTitle')}</h1>
      <AdminNav active="notifications" />
      <NotifyForm people={people} />
    </div>
  )
}
