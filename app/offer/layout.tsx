import type { Metadata } from 'next'
import { Suspense } from 'react'

export const metadata: Metadata = {
  title: 'آخر يوم — متجرك الإلكتروني بـ 6000 دج لمدة سنة | SiteDZ',
  description:
    'آخر يوم لعرض الافتتاح: متجر إلكتروني احترافي + مساعد ذكي AI بـ 6000 دج لمدة سنة. ينتهي الليلة على منتصف الليل ويعود السعر العادي.',
  openGraph: {
    title: 'آخر يوم — متجرك الإلكتروني بـ 6,000 دج للسنة',
    description:
      'العرض ينتهي الليلة على منتصف الليل، وبعدها يعود الاشتراك العادي. ادفع وأرسل الإثبات عبر واتساب.',
    url: 'https://www.sitedz.com/offer',
    siteName: 'SiteDZ',
    type: 'website',
    locale: 'ar_DZ',
  },
}

export default function OfferLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <Suspense>{children}</Suspense>
}
