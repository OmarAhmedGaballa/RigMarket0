'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import { useI18n } from '@/components/i18n-provider'
import { buttonVariants } from '@/components/ui/button'

/** Header bell. Refreshes on every page change and once a minute. */
export function NotificationBell() {
  const { t } = useI18n()
  const pathname = usePathname()
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    let alive = true
    async function load() {
      try {
        const res = await fetch('/api/notifications', { cache: 'no-store' })
        if (res.ok && alive) setUnread((await res.json()).unread)
      } catch {
        // offline: keep the last number
      }
    }
    load()
    const timer = setInterval(load, 60_000)
    const clear = () => setUnread(0)
    window.addEventListener('notifications-read', clear)
    return () => {
      alive = false
      clearInterval(timer)
      window.removeEventListener('notifications-read', clear)
    }
  }, [pathname])

  const label = unread ? `${t('nt.title')} (${unread})` : t('nt.title')
  return (
    <Link href="/notifications" aria-label={label} title={label} className={buttonVariants({ variant: 'ghost', size: 'icon', className: 'relative' })}>
      <Bell aria-hidden="true" />
      {unread > 0 && (
        <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </Link>
  )
}
