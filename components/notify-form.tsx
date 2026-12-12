'use client'

import { useState } from 'react'
import { sendNotification } from '@/app/actions/notifications'
import { useFormAction } from '@/lib/use-form-action'
import { useI18n } from '@/components/i18n-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

type Person = { id: string; name: string; email: string }

export function NotifyForm({ people }: { people: Person[] }) {
  const { t } = useI18n()
  const { state, onSubmit, pending } = useFormAction(sendNotification)
  const [audience, setAudience] = useState('all')
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-xl border bg-card p-5 text-sm">
      <Textarea name="body" required minLength={2} maxLength={500} rows={4} dir="auto" aria-label={t('nt.message')} placeholder={t('nt.message')} />
      <div className="flex flex-wrap gap-6">
        {['all', 'some'].map((value) => (
          <label key={value} className="flex items-center gap-2">
            <input type="radio" name="audience" value={value} checked={audience === value} onChange={() => setAudience(value)} />
            {t(value === 'all' ? 'nt.all' : 'nt.some')}
          </label>
        ))}
      </div>
      {audience === 'some' && (
        <>
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('nt.search')} aria-label={t('nt.search')} />
          <ul className="max-h-64 overflow-y-auto rounded-lg border p-2">
            {people.map((p) => (
              // Hidden, not removed, so ticked people stay selected while searching.
              <li key={p.id} hidden={!`${p.name} ${p.email}`.toLowerCase().includes(q)}>
                <label className="flex items-center gap-2 py-1">
                  <input type="checkbox" name="users" value={p.id} />
                  <span>{p.name}</span>
                  <bdi className="truncate text-xs text-muted-foreground">{p.email}</bdi>
                </label>
              </li>
            ))}
          </ul>
        </>
      )}
      {state?.error && (
        <p role="alert" className="text-destructive">
          {state.error}
        </p>
      )}
      {state?.success && (
        <p role="status" className="text-success">
          {state.success}
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {t('nt.send')}
      </Button>
    </form>
  )
}
