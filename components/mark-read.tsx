'use client'

import { useEffect } from 'react'
import { markNotificationsRead } from '@/app/actions/notifications'

export function MarkRead() {
  useEffect(() => {
    markNotificationsRead().then(() => window.dispatchEvent(new Event('notifications-read')))
  }, [])
  return null
}
