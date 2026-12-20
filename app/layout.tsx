import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono, IBM_Plex_Sans_Arabic } from 'next/font/google'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { SupportButtons } from '@/components/whatsapp-button'
import { ThemeProvider } from '@/components/theme-provider'
import { I18nProvider } from '@/components/i18n-provider'
import { CartProvider } from '@/components/cart-provider'
import { Toaster } from '@/components/ui/sonner'
import { cookies } from 'next/headers'
import { AnnouncementBanner, ANNOUNCEMENT_COOKIE } from '@/components/announcement-banner'
import { getActiveAnnouncement } from '@/lib/announcement'
import { getI18n } from '@/lib/i18n/server'
import { siteUrl } from '@/lib/site'
import './globals.css'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-arabic',
  display: 'swap',
})

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n()
  return {
    metadataBase: new URL(siteUrl()),
    title: t('meta.title'),
    description: t('meta.description'),
    openGraph: {
      type: 'website',
      siteName: 'RigMarket',
      title: t('meta.title'),
      description: t('meta.description'),
      images: [{ url: '/images/hero.webp' }],
    },
    twitter: { card: 'summary_large_image', title: t('meta.title'), description: t('meta.description'), images: ['/images/hero.webp'] },
    icons: {
      icon: [
        { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
        { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
        { url: '/icon.svg', type: 'image/svg+xml' },
      ],
      apple: '/apple-icon.png',
    },
  }
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafbfc' },
    { media: '(prefers-color-scheme: dark)', color: '#16181d' },
  ],
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [{ locale, dir, messages }, announcement, cookieStore] = await Promise.all([getI18n(), getActiveAnnouncement(), cookies()])
  const dismissed = cookieStore.get(ANNOUNCEMENT_COOKIE)?.value
  const showAnnouncement = announcement && dismissed !== announcement.id ? announcement : null

  return (
    <html
      lang={locale}
      dir={dir}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${plexArabic.variable}`}
    >
      <body className="flex min-h-dvh flex-col antialiased">
        <ThemeProvider>
          <I18nProvider locale={locale} messages={messages}>
            <CartProvider>
              {showAnnouncement && <AnnouncementBanner key={showAnnouncement.id} id={showAnnouncement.id} text={showAnnouncement.text} />}
              <SiteHeader />
              <main className="flex-1">{children}</main>
              <SiteFooter />
              <SupportButtons />
              <Toaster dir={dir} position="top-center" />
            </CartProvider>
          </I18nProvider>
        </ThemeProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
