import { Check, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export const TRACK_STEPS = ['placed', 'confirmed', 'shipped', 'delivered'] as const

type Props = {
  status: string
  /** Translated name of each step, in the same order as TRACK_STEPS. */
  labels: string[]
  title: string
  cancelledText: string
}

/** Progress bar: placed -> confirmed -> shipped -> delivered. Follows the page direction (RTL/LTR). */
export function OrderTracker({ status, labels, title, cancelledText }: Props) {
  if (status === 'cancelled') {
    return (
      <div role="status" className="mt-6 flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        <X className="size-4 shrink-0" aria-hidden="true" />
        {cancelledText}
      </div>
    )
  }

  const idx = Math.max(0, TRACK_STEPS.indexOf(status as (typeof TRACK_STEPS)[number]))
  const finished = status === 'delivered'

  return (
    <section className="mt-6 rounded-xl border bg-card p-5" aria-label={title}>
      <ol className="flex items-start">
        {TRACK_STEPS.map((step, i) => {
          const done = i < idx || finished
          const current = i === idx && !finished
          return (
            <li key={step} aria-current={current ? 'step' : undefined} className="relative flex flex-1 flex-col items-center gap-2 text-center">
              {i > 0 && (
                <span aria-hidden="true" className={cn('absolute start-0 end-1/2 top-4 h-0.5 -translate-y-1/2', i <= idx || finished ? 'bg-primary' : 'bg-border')} />
              )}
              {i < TRACK_STEPS.length - 1 && (
                <span aria-hidden="true" className={cn('absolute start-1/2 end-0 top-4 h-0.5 -translate-y-1/2', i < idx || finished ? 'bg-primary' : 'bg-border')} />
              )}
              <span
                className={cn(
                  'relative z-10 flex size-8 items-center justify-center rounded-full border-2 text-xs font-semibold',
                  done && 'border-primary bg-primary text-primary-foreground',
                  current && 'border-primary bg-background text-primary ring-4 ring-primary/20',
                  !done && !current && 'border-border bg-background text-muted-foreground',
                )}
              >
                {done ? <Check className="size-4" aria-hidden="true" /> : i + 1}
              </span>
              <span className={cn('text-xs leading-tight', done || current ? 'font-medium text-foreground' : 'text-muted-foreground')}>{labels[i]}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
