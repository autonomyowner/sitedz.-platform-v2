'use client'

import { useLanguage } from '@/lib/LanguageContext'
import { localText } from '@/lib/translations'

import { BRAND, CONTACT } from '@/lib/brand'

const WHATSAPP_NUMBER = CONTACT.whatsapp
const WHATSAPP_DISPLAY = CONTACT.whatsappDisplay
const AGENCY_URL = BRAND.url

export default function AgencySection() {
  const { language } = useLanguage()
  const L = (ar: string, en: string, fr: string) => localText(language, { ar, en, fr })

  const whatsappHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    L(
      'مرحبا، أريد موقعاً أو تطبيقاً مخصصاً لمشروعي.',
      'Hello, I need a custom website or mobile app for my project.',
      'Bonjour, je souhaite un site ou une application sur mesure pour mon projet.'
    )
  )}`

  const services = [
    {
      title: L('مواقع مخصصة', 'Custom websites', 'Sites web sur mesure'),
      desc: L(
        'موقع مبني من الصفر حسب حاجتك، بتصميم وأداء احترافيين.',
        'Built from scratch to your exact needs, with professional design and performance.',
        'Conçu de zéro selon vos besoins, avec design et performance professionnels.'
      ),
    },
    {
      title: L('تطبيقات الهاتف', 'Mobile apps', 'Applications mobiles'),
      desc: L(
        'تطبيقات أندرويد و iOS لمتجرك أو لخدمتك، مربوطة بنظامك.',
        'Android and iOS apps for your store or service, connected to your systems.',
        'Applications Android et iOS pour votre boutique ou service, connectées à vos systèmes.'
      ),
    },
    {
      title: L('حلول وأنظمة خاصة', 'Custom systems', 'Systèmes sur mesure'),
      desc: L(
        'لوحات تحكم، ربط APIs، وأتمتة العمليات حسب نشاطك.',
        'Dashboards, API integrations, and workflow automation for your business.',
        'Tableaux de bord, intégrations API et automatisation de vos processus.'
      ),
    },
  ]

  return (
    <section id="agency" className="py-16 sm:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 shadow-sm">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-24 -left-16 h-72 w-72 rounded-full bg-[#00AEEF]/10 blur-3xl" />
            <div className="absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-[#F7941D]/10 blur-3xl" />
          </div>

          <div className="relative p-6 sm:p-12 lg:p-16">
            <div className="text-center">
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#0054A6]/15 bg-white px-4 py-1.5 text-sm font-semibold text-[#0054A6]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F7941D]" />
                {L('وكالة SiteDz', 'SiteDz Agency', 'Agence SiteDz')}
              </span>

              <h2
                className="mx-auto max-w-3xl text-3xl font-bold leading-tight text-slate-900 sm:text-4xl lg:text-5xl"
                style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
              >
                {L(
                  'تحتاج موقعاً أو تطبيقاً مخصصاً؟',
                  'Need a custom website or mobile app?',
                  'Besoin d’un site ou d’une application sur mesure ?'
                )}
              </h2>

              <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-slate-600">
                {L(
                  'إذا كان مشروعك يحتاج أكثر من متجر جاهز، وكالتنا SiteDz تبني لك موقعاً أو تطبيقاً مخصصاً حسب متطلباتك.',
                  'If your project needs more than a ready-made store, our agency SiteDz builds a custom website or mobile app tailored to your requirements.',
                  'Si votre projet dépasse une boutique prête à l’emploi, notre agence SiteDz développe un site ou une application sur mesure.'
                )}
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {services.map((s) => (
                <div
                  key={s.title}
                  className="rounded-2xl border border-slate-200 bg-white p-5 text-start shadow-sm"
                >
                  <h3 className="text-base font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
              <a
                href={AGENCY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#0054A6] px-6 py-4 text-base font-bold text-white shadow-lg shadow-[#0054A6]/20 transition hover:brightness-110 sm:px-8 sm:text-lg"
              >
                {L('زُر موقع الوكالة', 'Visit the agency site', 'Voir le site de l’agence')}
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <path d="M15 3h6v6" />
                  <path d="M10 14L21 3" />
                </svg>
              </a>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#22B14C] px-6 py-4 text-base font-bold text-white shadow-lg shadow-[#22B14C]/20 transition hover:brightness-110 sm:px-8 sm:text-lg"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.8 14.06c-.24.68-1.42 1.3-1.95 1.35-.53.05-1.03.24-3.5-.73-2.98-1.18-4.86-4.27-5.01-4.47-.15-.2-1.19-1.58-1.19-3.02 0-1.43.75-2.14 1.02-2.43.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.58.83 2.01.9 2.16.07.15.12.32.02.51-.1.2-.15.32-.3.5-.15.17-.31.38-.45.51-.15.15-.3.31-.13.6.17.3.76 1.25 1.63 2.03 1.12 1 2.06 1.31 2.36 1.46.3.15.47.13.65-.08.17-.2.74-.86.94-1.16.2-.3.4-.25.66-.15.27.1 1.7.8 1.99.95.3.15.49.22.56.34.07.13.07.75-.17 1.43Z" />
                </svg>
                {L('واتساب', 'WhatsApp', 'WhatsApp')} —{' '}
                <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{WHATSAPP_DISPLAY}</span>
              </a>
            </div>

            <p className="mt-4 text-center text-sm text-slate-500">
              {L(
                'استشارة أولية مجانية — أخبرنا بمشروعك ونقترح عليك الحل المناسب.',
                'Free initial consultation — tell us about your project and we’ll propose the right solution.',
                'Consultation initiale gratuite — parlez-nous de votre projet et nous proposerons la bonne solution.'
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
