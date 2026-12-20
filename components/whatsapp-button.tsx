import { Mail, MessageCircle } from 'lucide-react'
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP_DISPLAY, emailLink, whatsappLink } from '@/lib/config'
import { getI18n } from '@/lib/i18n/server'

const base =
  'flex size-11 items-center justify-center rounded-full shadow-lg outline-none transition-transform hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring'

/** Floating customer-service buttons: email above WhatsApp. The number is not for phone calls. */
export async function SupportButtons() {
  const { t } = await getI18n()
  const emailName = `${t('email.label')}: ${SUPPORT_EMAIL}`
  const whatsappName = `${t('wa.label')}: ${SUPPORT_WHATSAPP_DISPLAY}`
  return (
    <div className="fixed end-4 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] z-40 flex flex-col gap-2.5">
      <a href={emailLink(t('wa.greeting'))} target="_blank" rel="noopener noreferrer" aria-label={emailName} title={emailName} className={`${base} bg-primary text-primary-foreground`}>
        <Mail className="size-5" aria-hidden="true" />
      </a>
      <a
        href={whatsappLink(t('wa.greeting'))}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={whatsappName}
        title={whatsappName}
        className={`${base} bg-[#25D366] text-[#06260f]`}
      >
        <MessageCircle className="size-5" aria-hidden="true" />
      </a>
    </div>
  )
}
