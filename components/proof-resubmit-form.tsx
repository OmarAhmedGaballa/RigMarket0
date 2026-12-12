'use client'

import { resubmitPaymentProof } from '@/app/actions/orders'
import { useFormAction } from '@/lib/use-form-action'
import { useI18n } from '@/components/i18n-provider'
import { ImageInput } from '@/components/image-input'
import { Button } from '@/components/ui/button'

export function ProofResubmitForm({ orderId, reason }: { orderId: number; reason: string }) {
  const { t } = useI18n()
  const { state, onSubmit, pending } = useFormAction(resubmitPaymentProof)
  return (
    <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
      <input type="hidden" name="id" value={orderId} />
      <p className="font-medium text-destructive">{t('orders.proofRejected')}</p>
      <p>
        {t('orders.proofReason')}: <span dir="auto">{reason}</span>
      </p>
      <ImageInput name="paymentProof" label={t('checkout.proof')} hint={t('checkout.proofHint')} required />
      {state?.error && (
        <p role="alert" className="text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {t('orders.proofResend')}
      </Button>
    </form>
  )
}
