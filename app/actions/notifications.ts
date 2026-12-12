'use server'

import { and, eq, inArray, isNull } from 'drizzle-orm'
import { db } from '@/lib/db'
import { notifications, user } from '@/lib/db/schema'
import { getCurrentUser } from '@/lib/session'
import { getI18n } from '@/lib/i18n/server'
import { text } from '@/lib/validation'
import type { FormState } from './listings'

export async function markNotificationsRead() {
  const me = await getCurrentUser()
  if (!me) return
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, me.id), isNull(notifications.readAt)))
}

/** Admin: send a message to everyone, or only to the ticked accounts. */
export async function sendNotification(_prev: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getI18n()
  const me = await getCurrentUser()
  if (!me || me.role !== 'admin') return { error: t('err.unauthorized') }

  const body = text(formData, 'body', 500)
  if (body.length < 2) return { error: t('nt.errBody') }
  const toAll = formData.get('audience') === 'all'
  const ids = formData.getAll('users').filter((v): v is string => typeof v === 'string')
  if (!toAll && ids.length === 0) return { error: t('nt.errNobody') }

  // Only real accounts, whatever the browser sent.
  const targets = await db
    .select({ id: user.id })
    .from(user)
    .where(toAll ? undefined : inArray(user.id, ids))
  if (targets.length === 0) return { error: t('nt.errNobody') }

  for (let i = 0; i < targets.length; i += 1000) {
    await db.insert(notifications).values(targets.slice(i, i + 1000).map((u) => ({ userId: u.id, kind: 'admin', body })))
  }
  return { success: t('nt.sent', { n: targets.length }) }
}
