'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useLanguage } from '@/lib/LanguageContext'
import { localText } from '@/lib/translations'

const APK_URL = process.env.NEXT_PUBLIC_APK_URL || ''

export default function MobileApp() {
  const { language } = useLanguage()
  const L = (ar: string, en: string, fr: string) => localText(language, { ar, en, fr })

  const features = [
    L('إشعارات فورية بكل طلب جديد', 'Instant alerts on every new order', 'Alertes instantanées à chaque commande'),
    L('إدارة الطلبات وتحديث حالتها', 'Manage orders & update their status', 'Gérez les commandes et leur statut'),
    L('إضافة المنتجات بالصور في ثوانٍ', 'Add products with photos in seconds', 'Ajoutez des produits avec photos en secondes'),
  ]

  return (
    <section id="mobile-app" className="py-16 sm:py-24 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#0054A6] shadow-xl">
          {/* Background decorations */}
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-24 -right-16 h-80 w-80 rounded-full bg-[#00AEEF]/20 blur-3xl" />
            <div className="absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-[#F7941D]/15 blur-3xl" />
          </div>

          <div className="relative grid items-center gap-10 p-6 sm:p-12 lg:grid-cols-2 lg:p-16">
            {/* Copy */}
            <div className="text-center lg:text-start">
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-sm font-semibold text-white backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22B14C]" />
                {L('تطبيق البائع — أندرويد', 'Seller App — Android', 'Application Vendeur — Android')}
              </span>

              <h2
                className="text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl"
                style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
              >
                {L(
                  'أدِر متجرك من هاتفك',
                  'Run your store from your pocket',
                  'Gérez votre boutique depuis votre poche'
                )}
              </h2>

              <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-white/80 lg:mx-0">
                {L(
                  'استقبل الطلبات بإشعارات فورية، أضِف وعدّل منتجاتك بالصور، وتابع متجرك أينما كنت.',
                  'Receive orders with instant alerts, add and edit products with photos, and keep track of your store anywhere.',
                  'Recevez les commandes avec alertes instantanées, gérez vos produits avec photos, et suivez votre boutique partout.'
                )}
              </p>

              <ul className="mx-auto mt-7 max-w-md space-y-3 text-start lg:mx-0">
                {features.map((f) => (
                  <li key={f} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full bg-[#22B14C]">
                      <svg width="13" height="13" viewBox="0 0 12 12" fill="none">
                        <path d="M2.5 6L5 8.5L9.5 3.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <span className="leading-relaxed text-white/85">{f}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-9 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center lg:justify-start sm:justify-center">
                {APK_URL ? (
                  <a
                    href={APK_URL}
                    className="group inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#F7941D] px-6 py-4 text-base font-bold text-white shadow-lg shadow-[#F7941D]/25 transition hover:brightness-105 hover:shadow-xl hover:shadow-[#F7941D]/30 sm:px-8 sm:text-lg"
                  >
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <path d="M7 10l5 5 5-5" />
                      <path d="M12 15V3" />
                    </svg>
                    {L('تحميل التطبيق (APK)', 'Download the app (APK)', 'Télécharger l’app (APK)')}
                  </a>
                ) : (
                  <Link
                    href="/get-app"
                    className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#F7941D] px-6 py-4 text-base font-bold text-white shadow-lg shadow-[#F7941D]/25 transition hover:brightness-105 sm:px-8 sm:text-lg"
                  >
                    {L('احصل على التطبيق', 'Get the app', 'Obtenir l’application')}
                  </Link>
                )}

                <Link
                  href="/get-app"
                  className="inline-flex items-center justify-center rounded-2xl border border-white/25 px-6 py-4 text-base font-semibold text-white transition hover:bg-white hover:text-[#0054A6] sm:px-8 sm:text-lg"
                >
                  {L('تفاصيل أكثر', 'Learn more', 'En savoir plus')}
                </Link>
              </div>

              <p className="mt-4 text-sm text-white/55">
                {L('أندرويد 8.0 وما فوق', 'Android 8.0 and above', 'Android 8.0 et plus')}
              </p>
            </div>

            {/* AI-generated app visual */}
            <div className="flex justify-center lg:justify-end">
              <div className="group relative w-full max-w-[15rem] sm:max-w-xs lg:max-w-sm">
                {/* Glow behind the image */}
                <div className="pointer-events-none absolute -inset-6 rounded-[3rem] bg-[#00AEEF]/20 blur-3xl" />

                <div className="relative overflow-hidden rounded-[2rem] border border-white/15 shadow-2xl shadow-black/40">
                  <Image
                    src="/images/mobile-app-ai.webp"
                    alt={L(
                      'تطبيق البائع SiteDZ — إشعارات الطلبات على هاتفك',
                      'SiteDZ seller app — order notifications on your phone',
                      'Application vendeur SiteDZ — notifications de commandes sur votre téléphone'
                    )}
                    width={896}
                    height={1152}
                    className="h-auto w-full transition duration-500 group-hover:scale-[1.03]"
                  />
                  {/* Bottom scrim so the CTA stays legible */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent" />

                  {/* Floating APK CTA on the image */}
                  {APK_URL ? (
                    <a
                      href={APK_URL}
                      className="absolute bottom-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-[#F7941D] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#F7941D]/40 transition hover:brightness-110"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <path d="M7 10l5 5 5-5" />
                        <path d="M12 15V3" />
                      </svg>
                      {L('حمّل APK', 'Get the APK', 'Télécharger l’APK')}
                    </a>
                  ) : (
                    <Link
                      href="/get-app"
                      className="absolute bottom-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-[#F7941D] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#F7941D]/40 transition hover:brightness-110"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <path d="M7 10l5 5 5-5" />
                        <path d="M12 15V3" />
                      </svg>
                      {L('حمّل APK', 'Get the APK', 'Télécharger l’APK')}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
