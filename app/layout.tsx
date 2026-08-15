import type { Metadata } from 'next'
import { Outfit, Plus_Jakarta_Sans, Cairo, Bodoni_Moda } from 'next/font/google'
import Script from 'next/script'
import './globals.css'
import { Providers } from './providers'
import { MetaPixel } from '@/components/MetaPixel'

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
})

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
})

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  variable: '--font-cairo',
  display: 'swap',
})

// Serif display face used only by the Editorial Luxe landing-page template.
// Latin-only (no Arabic glyphs) — Arabic headlines fall back to Cairo.
const bodoniModa = Bodoni_Moda({
  subsets: ['latin'],
  variable: '--font-bodoni',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
})

export const metadata: Metadata = {
  metadataBase: new URL('https://www.sitedz.com'),
  title: 'SiteDZ | حلول التوصيل للتجارة الإلكترونية في الجزائر',
  description: 'الحل الذكي للتخزين والتوصيل لبائعي التجارة الإلكترونية الجزائريين. خزّن، وصّل، ووسّع بسهولة.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  manifest: '/site.webmanifest',
  openGraph: {
    title: 'SiteDZ — منصة إنشاء المتاجر الإلكترونية في الجزائر',
    description: 'أنشئ متجرك الإلكتروني الاحترافي في دقائق. البديل الجزائري لشوبيفاي: منتجات غير محدودة، إشعارات فورية للطلبات، وربط مباشر مع شركات التوصيل.',
    url: 'https://www.sitedz.com',
    siteName: 'SiteDZ',
    type: 'website',
    locale: 'ar_DZ',
    images: [{ url: '/logo.png', alt: 'SiteDZ' }],
  },
  twitter: {
    card: 'summary',
    title: 'SiteDZ — منصة إنشاء المتاجر الإلكترونية في الجزائر',
    description: 'أنشئ متجرك الإلكتروني الاحترافي في دقائق. البديل الجزائري لشوبيفاي للبائعين الجزائريين.',
    images: ['/logo.png'],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ar" dir="rtl" className={`${outfit.variable} ${plusJakartaSans.variable} ${cairo.variable} ${bodoniModa.variable}`}>
      <head>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-CY1K7LJBPB"
          strategy="lazyOnload"
        />
        <Script id="ga4-init" strategy="lazyOnload">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-CY1K7LJBPB');
          `}
        </Script>
      </head>
      <body style={{ fontFamily: 'var(--font-cairo), var(--font-plus-jakarta), sans-serif' }}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'Organization',
                  '@id': 'https://www.sitedz.com/#organization',
                  name: 'SiteDZ',
                  alternateName: 'SiteDZ',
                  url: 'https://www.sitedz.com',
                  logo: 'https://www.sitedz.com/logo.png',
                  description:
                    'منصة إنشاء المتاجر الإلكترونية للبائعين الجزائريين — البديل الجزائري لشوبيفاي.',
                  areaServed: { '@type': 'Country', name: 'Algeria' },
                },
                {
                  '@type': 'WebSite',
                  '@id': 'https://www.sitedz.com/#website',
                  url: 'https://www.sitedz.com',
                  name: 'SiteDZ',
                  alternateName: 'SiteDZ',
                  inLanguage: 'ar-DZ',
                  publisher: { '@id': 'https://www.sitedz.com/#organization' },
                },
                {
                  '@type': 'SoftwareApplication',
                  name: 'SiteDZ',
                  applicationCategory: 'BusinessApplication',
                  operatingSystem: 'Web, Android',
                  description:
                    'أنشئ متجرك الإلكتروني في دقائق: منتجات غير محدودة، شات بوت ذكي، وربط مباشر مع شركات التوصيل في الجزائر.',
                  offers: {
                    '@type': 'Offer',
                    price: '1000',
                    priceCurrency: 'DZD',
                  },
                },
              ],
            }),
          }}
        />
        <MetaPixel />
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
