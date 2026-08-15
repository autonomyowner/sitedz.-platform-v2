'use client'

import Link from 'next/link'
import { useLanguage } from '@/lib/LanguageContext'
import { localText } from '@/lib/translations'
import LanguageToggle from '@/components/ui/LanguageToggle'

const APK_URL = process.env.NEXT_PUBLIC_APK_URL || ''

type IconProps = { className?: string }

function BellIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  )
}

function BoxIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <path d="M3.27 6.96 12 12.01l8.73-5.05" />
      <path d="M12 22.08V12" />
    </svg>
  )
}

function PlusImageIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="2.5" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="m21 15-3.5-3.5L9 20" />
      <path d="M15 7h4M17 5v4" />
    </svg>
  )
}

function GlobeIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z" />
    </svg>
  )
}

function DownloadIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="M7 10l5 5 5-5" />
      <path d="M12 15V3" />
    </svg>
  )
}

export default function GetAppPage() {
  const { language, dir } = useLanguage()
  const L = (ar: string, en: string, fr: string) => localText(language, { ar, en, fr })

  const features = [
    {
      Icon: BellIcon,
      title: L('إشعارات فورية بالطلبات', 'Instant order alerts', 'Alertes de commande instantanées'),
      desc: L(
        'يصلك تنبيه صوتي فوري عند كل طلب جديد، حتى وهاتفك بعيد عنك.',
        'A sound alert reaches you the moment a new order arrives — even when your phone is away.',
        'Une alerte sonore vous parvient dès qu’une nouvelle commande arrive, même loin du téléphone.'
      ),
    },
    {
      Icon: BoxIcon,
      title: L('إدارة الطلبات', 'Manage orders', 'Gérer les commandes'),
      desc: L(
        'اطّلع على الطلبات الجديدة، وحدّث حالتها (قيد المعالجة، تم الشحن، تم التسليم) وتابع كل شيء من هاتفك.',
        'See new orders, update their status (processing, shipped, delivered) and track everything from your pocket.',
        'Consultez les nouvelles commandes, mettez à jour leur statut et suivez tout depuis votre poche.'
      ),
    },
    {
      Icon: PlusImageIcon,
      title: L('إضافة المنتجات بالصور', 'Add products with photos', 'Ajoutez des produits avec photos'),
      desc: L(
        'التقط صورة للمنتج أو اخترها من المعرض، حدّد السعر والمخزون وانشره في متجرك خلال ثوانٍ.',
        'Snap a photo or pick from your gallery, set the price and stock, and publish to your store in seconds.',
        'Prenez une photo ou choisissez depuis la galerie, définissez le prix et le stock, publiez en quelques secondes.'
      ),
    },
    {
      Icon: GlobeIcon,
      title: L('ثلاث لغات مع دعم RTL', 'Three languages + RTL', 'Trois langues + RTL'),
      desc: L(
        'العربية والفرنسية والإنجليزية مع دعم كامل للكتابة من اليمين إلى اليسار.',
        'Arabic, French and English with full right-to-left support.',
        'Arabe, français et anglais avec prise en charge complète du RTL.'
      ),
    },
  ]

  const steps = [
    L('حمّل ملف APK من الزر أعلاه.', 'Download the APK file using the button above.', 'Téléchargez le fichier APK avec le bouton ci-dessus.'),
    L(
      'إذا طُلب منك، فعّل خيار «التثبيت من مصادر غير معروفة» في إعدادات أندرويد.',
      'If prompted, allow “Install from unknown sources” in your Android settings.',
      'Si demandé, autorisez « Installer depuis des sources inconnues » dans les paramètres Android.'
    ),
    L('افتح الملف وثبّت التطبيق.', 'Open the file and install the app.', 'Ouvrez le fichier et installez l’application.'),
    L('سجّل الدخول بحساب SiteDZ الخاص بك وابدأ البيع.', 'Sign in with your SiteDZ account and start selling.', 'Connectez-vous avec votre compte SiteDZ et commencez à vendre.'),
  ]

  return (
    <div dir={dir} className="relative min-h-screen overflow-hidden bg-[#003a73] text-white">
      {/* Backdrop */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0054A6] via-[#004585] to-[#002a55]" />
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-[#00AEEF]/20 blur-3xl" />

      <div className="relative">
        {/* Header */}
        <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-2xl font-extrabold tracking-tight">
            SiteDZ
          </Link>
          <LanguageToggle />
        </header>

        {/* Hero */}
        <section className="mx-auto max-w-5xl px-6 pb-12 pt-8 text-center">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-sm font-semibold backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-[#22B14C]" />
            {L('تطبيق البائع — أندرويد', 'Seller App — Android', 'Application Vendeur — Android')}
          </span>
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            {L(
              'أدِر متجرك من هاتفك — طلبات ومنتجات وإشعارات فورية',
              'Run your store from your pocket — orders, products & instant alerts',
              'Gérez votre boutique depuis votre poche — commandes, produits et alertes'
            )}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-white/75">
            {L(
              'استقبل الطلبات بإشعارات فورية، أضِف وعدّل المنتجات بالصور، وتابع كل شيء مباشرةً.',
              'Receive orders with instant alerts, add and edit products with photos, and track everything in real time.',
              'Recevez les commandes avec des alertes instantanées, ajoutez des produits avec photos, et suivez tout en temps réel.'
            )}
          </p>

          <div className="mt-9 flex flex-col items-center gap-3">
            {APK_URL ? (
              <a
                href={APK_URL}
                className="group inline-flex items-center gap-2.5 rounded-2xl bg-[#F7941D] px-10 py-4 text-lg font-bold text-white shadow-lg shadow-[#F7941D]/25 transition hover:brightness-105 hover:shadow-xl hover:shadow-[#F7941D]/30"
              >
                <DownloadIcon className="h-5 w-5" />
                {L('تحميل التطبيق (APK)', 'Download the app (APK)', 'Télécharger l’app (APK)')}
              </a>
            ) : (
              <div className="rounded-2xl border border-white/15 bg-white/10 px-10 py-4 text-lg font-bold backdrop-blur">
                {L('متوفر قريباً', 'Available soon', 'Bientôt disponible')}
              </div>
            )}
            <span className="text-sm text-white/60">
              {L('أندرويد 8.0 وما فوق', 'Android 8.0 and above', 'Android 8.0 et plus')}
            </span>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-5xl px-6 py-8">
          <div className="grid gap-4 sm:grid-cols-2">
            {features.map(({ Icon, title, desc }) => (
              <div
                key={title}
                className="group rounded-2xl border border-white/10 bg-white/[0.07] p-6 backdrop-blur transition hover:border-white/20 hover:bg-white/10"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white/90 transition group-hover:bg-white/15">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-xl font-bold">{title}</h3>
                <p className="mt-2 leading-relaxed text-white/70">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Install steps */}
        <section className="mx-auto max-w-5xl px-6 py-8">
          <div className="rounded-2xl border border-white/10 bg-white p-6 text-[#111827] shadow-xl sm:p-8">
            <h2 className="text-2xl font-extrabold text-[#0054A6]">
              {L('كيفية التثبيت', 'How to install', 'Comment installer')}
            </h2>
            <ol className="mt-6 space-y-4">
              {steps.map((s, i) => (
                <li key={i} className="flex items-start gap-3.5">
                  <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#0054A6] text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="pt-0.5 leading-relaxed text-[#374151]">{s}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <footer className="mx-auto max-w-5xl px-6 py-10 text-center text-sm text-white/55">
          <Link href="/" className="underline-offset-4 hover:text-white hover:underline">
            {L('العودة إلى الموقع', 'Back to website', 'Retour au site')}
          </Link>
          <span className="mx-2">·</span>
          sitedz.com
        </footer>
      </div>
    </div>
  )
}
