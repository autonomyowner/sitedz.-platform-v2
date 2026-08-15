import type { Metadata } from 'next';
import ContactPageClient from '@/components/landing/ContactPageClient';

const BASE = 'https://www.sitedz.com';

export const metadata: Metadata = {
  title: 'اتصل بنا | SiteDZ — منصة التجارة الإلكترونية في الجزائر',
  description:
    'تواصل مع فريق SiteDZ عبر الهاتف، واتساب أو البريد الإلكتروني. نحن هنا لمساعدتك في إنشاء متجرك الإلكتروني في الجزائر.',
  alternates: { canonical: `${BASE}/contact` },
  openGraph: {
    title: 'اتصل بنا | SiteDZ',
    description:
      'تواصل مع فريق SiteDZ عبر الهاتف، واتساب أو البريد الإلكتروني.',
    url: `${BASE}/contact`,
    siteName: 'SiteDZ',
    type: 'website',
    locale: 'ar_DZ',
  },
};

export default function ContactPage() {
  return <ContactPageClient />;
}
