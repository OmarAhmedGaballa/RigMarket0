import Link from 'next/link'
import { Mail, MessageCircle } from 'lucide-react'
import { CATEGORIES, categoryName } from '@/lib/categories'
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP_DISPLAY, emailLink, whatsappLink } from '@/lib/config'
import { getI18n } from '@/lib/i18n/server'
import { buttonVariants } from '@/components/ui/button'

export async function SiteFooter() {
  const { t, locale } = await getI18n()
  return (
    <footer className="mt-16 border-t pb-[calc(8rem+env(safe-area-inset-bottom,0px))]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-[1.2fr_1.4fr_1fr] md:px-6">
        <div className="max-w-sm">
          <p className="font-semibold">RigMarket</p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t('footer.about')}</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-3">
          {CATEGORIES.slice(0, 9).map((c) => (
            <li key={c.slug}>
              <Link href={`/listings?category=${c.slug}`} className="text-muted-foreground hover:text-foreground">
                {categoryName(c, locale)}
              </Link>
            </li>
          ))}
        </ul>
        <div>
          <p className="font-semibold">{t('footer.support.title')}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t('footer.support.text')}</p>
          <p className="mt-2 font-mono text-lg font-semibold" dir="ltr">
            {SUPPORT_WHATSAPP_DISPLAY}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={whatsappLink(t('wa.greeting'))}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: 'outline' })}
            >
              <MessageCircle aria-hidden="true" />
              {t('footer.support.cta')}
            </a>
            <a href={emailLink(t('wa.greeting'))} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'outline' })}>
              <Mail aria-hidden="true" />
              {t('footer.support.emailCta')}
            </a>
          </div>
        </div>
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-2 px-4 py-4 text-center text-sm text-muted-foreground md:px-6">
          <nav aria-label={t('legal.nav')} className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            <Link href="/privacy" className="hover:text-foreground">{t('legal.privacy')}</Link>
            <Link href="/terms" className="hover:text-foreground">{t('legal.terms')}</Link>
            <Link href="/data-deletion" className="hover:text-foreground">{t('legal.dataDeletion')}</Link>
            <a href={emailLink()} target="_blank" rel="noopener noreferrer" dir="ltr" className="hover:text-foreground">{SUPPORT_EMAIL}</a>
          </nav>
          <p>© {new Date().getFullYear()} RigMarket</p>
        </div>
      </div>
    </footer>
  )
}
