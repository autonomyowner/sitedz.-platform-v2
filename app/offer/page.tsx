'use client'

import { useState, useEffect, useRef } from 'react'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { trackEvent, trackCustomEvent, sendServerEvent, generateEventId } from '@/lib/meta-pixel'
import { captureReferralCodeFromUrl } from '@/lib/referral'
import { CONTACT, PAYMENT } from '@/lib/brand'
import Image from 'next/image'

const TOTAL_SEATS = 50

// The founder offer closes tonight at midnight Algiers time (UTC+1, no DST),
// i.e. the next occurrence of 23:00 UTC. Computed from UTC so the deadline is
// the same for every visitor regardless of their device timezone.
function getOfferDeadline(now: number = Date.now()): number {
  const d = new Date(now)
  const deadline = Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    23, 0, 0, 0
  )
  return deadline > now ? deadline : deadline + 24 * 60 * 60 * 1000
}

type Lang = 'ar' | 'fr'

const t = {
  ar: {
    topBanner: '⏳ آخر يوم — عرض 6,000 دج للسنة ينتهي الليلة على منتصف الليل',
    badge: 'آخر يوم — ينتهي العرض الليلة',
    countdownTitle: 'ينتهي العرض خلال',
    countdownNote: 'بعد منتصف الليل يعود السعر إلى الاشتراك العادي — 12,000 دج للسنة',
    countdownEnded: 'انتهى العرض — تواصل معنا عبر واتساب',
    countdownHours: 'ساعة',
    countdownMinutes: 'دقيقة',
    countdownSeconds: 'ثانية',
    lastDayStrip: 'هذه آخر فرصة للاستفادة من سعر الافتتاح. بعد الليلة، الاشتراك يعود إلى سعره العادي.',
    seatsLabel: 'المقاعد المحجوزة',
    seatsTaken: 'محجوزة من {total}',
    seatsLeft: 'بقيت {left} مقاعد فقط — احجز مكانك قبل اكتمال العدد',
    seatsFull: 'اكتمل العدد — تواصل معنا عبر واتساب',
    heroTitle: 'أطلق متجرك الاحترافي وابدأ البيع اليوم',
    heroDesc: 'اليوم آخر يوم لسعر الافتتاح: سنة كاملة بجميع المميزات — متجر احترافي، مساعد ذكي، إشعارات فورية وتحليلات. الليلة يعود السعر العادي.',
    heroOldPrice: '12,000 دج',
    heroPrice: '6,000 دج',
    heroPeriod: '/ سنة',
    ctaPrimary: 'احجز مكانك الآن',
    trustChips: ['تفعيل في نفس اليوم', 'دعم مباشر عبر واتساب', 'بدون رسوم خفية'],
    ctaTrial: 'أو جرّب مجاناً لمدة 14 يوماً أولاً',
    socialProofDesc: 'بائعون جزائريون يستخدمون SiteDZ يومياً',
    featuresTitle: 'كل ما تحتاجه لتبيع أونلاين',
    features: [
      { title: 'متجر احترافي', desc: 'رابط خاص بك + قوالب جاهزة' },
      { title: 'إدارة كاملة', desc: 'منتجات، طلبات، مخزون' },
      { title: 'مساعد ذكي AI', desc: 'يرد على عملائك 24/7 تلقائياً' },
      { title: 'إشعارات فورية', desc: 'كل طلبية توصلك مباشرة' },
      { title: 'تحليلات المبيعات', desc: 'تابع أداء متجرك لحظة بلحظة' },
      { title: 'Meta Pixel', desc: 'تتبع إعلاناتك وتحويلاتك' },
    ],
    problemTitle: 'ما زلت تبيع عبر الرسائل الخاصة؟',
    problems: [
      'طلبات تضيع بين الرسائل',
      'لا تملك رابطاً احترافياً تشاركه',
      'لا تعرف كم بعت هذا الشهر',
      'العملاء يسألون ولا أحد يجيب',
    ],
    problemCta: 'SiteDZ يحل لك كل هذا',
    storesTitle: 'شاهد النتيجة بنفسك',
    howTitle: 'كيف تحجز مكانك؟',
    steps: [
      { title: 'حوّل 6,000 دج', desc: 'عبر BaridiMob أو RedotPay' },
      { title: 'أرسل إثبات الدفع', desc: 'لقطة شاشة عبر واتساب' },
      { title: 'نفعّل حسابك', desc: 'في نفس اليوم إن شاء الله' },
    ],
    founderTitle: 'عرض الافتتاح',
    founderDesc: 'آخر يوم — سنة كاملة، جميع المميزات، وسعر مثبّت قبل رجوع السعر العادي الليلة',
    founderPrice: '6,000',
    founderCurrency: 'دج',
    founderPeriod: '/ سنة',
    founderOldPrice: '12,000 دج',
    founderSavings: 'توفير 6,000 دج',
    founderFeatures: [
      'جميع المميزات مفتوحة',
      'لمدة سنة كاملة',
      'بدون رسوم إضافية',
      'سعر مثبّت — لا يرتفع عليك',
      'دعم مباشر عبر واتساب',
    ],
    compareTitle: 'ما الفرق؟',
    compareTrial: 'تجربة مجانية',
    compareTrialDesc: '14 يوماً، ثم تدفع السعر الكامل',
    compareOffer: 'عرض الافتتاح',
    compareOfferDesc: 'سنة كاملة، سعر مثبّت، وتوفير 6,000 دج',
    compareBest: 'الأفضل',
    paymentTitle: 'ادفع واحجز مكانك',
    paymentSub: 'عبر BaridiMob أو RedotPay، ثم أرسل الإثبات على واتساب',
    copied: 'تم النسخ',
    copy: 'نسخ',
    ctaWhatsapp: 'أرسل إثبات الدفع عبر واتساب',
    askWhatsapp: '💬 عندي سؤال قبل الدفع',
    heroAsk: '💬 عندك سؤال؟ اهدر معنا في واتساب',
    liveStoresTitle: 'متاجر حية الآن على SiteDZ — اضغط وشاهد بنفسك',
    ccpNote: 'ما عندكش BaridiMob؟ تقدر تدفع بتحويل CCP من البريد — راسلنا في واتساب ونرسلولك المعلومات.',
    guaranteeTitle: 'ضمان 7 أيام',
    guaranteeText: 'جرّب المنصة بثقة — إذا لم تناسبك خلال أول 7 أيام، نعيد لك مبلغك كاملاً. دون أي شروط.',
    faqTitle: 'الأسئلة الشائعة',
    faq: [
      {
        q: 'كيف أدفع؟',
        a: 'تحوّل 6,000 دج عبر BaridiMob أو RedotPay، ترسل لقطة شاشة للدفع عبر واتساب، وانتهى الأمر — دون بطاقة بنكية أو أي تعقيد.',
      },
      {
        q: 'متى يتم التفعيل؟',
        a: 'في نفس اليوم إن شاء الله — غالباً خلال ساعات من إرسال الإثبات، ونؤكد لك عبر واتساب فور تفعيل حسابك.',
      },
      {
        q: 'ماذا يحدث بعد انتهاء السنة؟',
        a: 'سعرك مثبّت — تجدد بنفس 6,000 دج حتى لو ارتفع السعر على المشتركين الجدد. هذه ميزة الخمسين الأوائل.',
      },
      {
        q: 'لا أملك خبرة تقنية، هل أستطيع؟',
        a: 'بكل بساطة — تختار قالباً جاهزاً، تضيف صورك وأسعارك، ومتجرك يصبح جاهزاً. وإذا احتجت مساعدة، فريق الدعم معك مباشرة على واتساب.',
      },
      {
        q: 'هل يمكنني التجربة قبل الدفع؟',
        a: 'نعم، لديك 14 يوماً تجربة مجانية دون أي دفع. لكن عرض السنة بـ 6,000 دج ينتهي الليلة على منتصف الليل، وبعدها يعود الاشتراك إلى سعره العادي.',
      },
      {
        q: 'متى ينتهي العرض بالضبط؟',
        a: 'الليلة على منتصف الليل بتوقيت الجزائر. أي دفع يصلنا قبل ذلك يُفعّل بسعر 6,000 دج للسنة، وبعدها يعود السعر إلى 12,000 دج.',
      },
    ],
    finalCtaTitle: 'آخر يوم — لا تفوّت الفرصة',
    finalCtaDesc: 'العرض ينتهي الليلة على منتصف الليل، وبعدها يعود الاشتراك العادي. احجز مكانك الآن.',
    finalCtaButton: 'احجز مكانك قبل منتصف الليل — 6,000 دج',
    stickyPrice: '6,000 دج / سنة',
    stickyCta: 'احجز قبل الليلة',
    footerTag: 'sitedz.com — منصة التجارة الإلكترونية للبائعين الجزائريين',
    whatsappMessage: 'سلام، درت التحويل تاع عرض الافتتاح وهذا هو الإثبات 👍',
    askWhatsappMessage: 'سلام، عندي سؤال على عرض 6000 دج 👋',
    refBanner: 'لديك تخفيض 500 دج من {name} 🎁 — سجّل الآن وسيُحتسب لك عند التفعيل',
  },
  fr: {
    topBanner: '⏳ Dernier jour — l\'offre à 6 000 DA/an se termine ce soir à minuit',
    badge: 'Dernier jour — l\'offre finit ce soir',
    countdownTitle: 'Fin de l\'offre dans',
    countdownNote: 'Après minuit, le tarif revient à l\'abonnement normal — 12 000 DA par an',
    countdownEnded: 'Offre terminée — contactez-nous sur WhatsApp',
    countdownHours: 'heures',
    countdownMinutes: 'minutes',
    countdownSeconds: 'secondes',
    lastDayStrip: 'C\'est la dernière chance de profiter du tarif d\'ouverture. Après ce soir, l\'abonnement revient à son prix normal.',
    seatsLabel: 'Places réservées',
    seatsTaken: 'réservées sur {total}',
    seatsLeft: 'Plus que {left} places — réservez avant la fin',
    seatsFull: 'Complet — contactez-nous sur WhatsApp',
    heroTitle: 'Ouvrez votre boutique pro et vendez dès aujourd\'hui',
    heroDesc: 'Dernier jour du tarif d\'ouverture : un an complet, toutes les fonctionnalités — boutique, assistant IA, notifications, analyses. Ce soir, le prix normal revient.',
    heroOldPrice: '12 000 DA',
    heroPrice: '6 000 DA',
    heroPeriod: '/ an',
    ctaPrimary: 'Réservez votre place',
    trustChips: ['Activation le jour même', 'Support WhatsApp direct', 'Sans frais cachés'],
    ctaTrial: 'Ou essayez gratuitement 14 jours d\'abord',
    socialProofDesc: 'Des vendeurs algériens utilisent SiteDZ chaque jour',
    featuresTitle: 'Tout ce qu\'il faut pour vendre en ligne',
    features: [
      { title: 'Boutique pro', desc: 'Votre propre lien + templates prêts' },
      { title: 'Gestion complète', desc: 'Produits, commandes, stocks' },
      { title: 'Assistant IA', desc: 'Répond à vos clients 24/7 automatiquement' },
      { title: 'Notifications instantanées', desc: 'Chaque commande vous arrive directement' },
      { title: 'Analyses des ventes', desc: 'Suivez vos performances en temps réel' },
      { title: 'Meta Pixel', desc: 'Suivez vos pubs et conversions' },
    ],
    problemTitle: 'Vous vendez encore en DM ?',
    problems: [
      'Commandes perdues dans les messages',
      'Pas de lien professionnel à partager',
      'Vous ne savez pas combien vous avez vendu ce mois',
      'Les clients posent des questions et personne pour répondre',
    ],
    problemCta: 'SiteDZ résout tout ça',
    storesTitle: 'Voyez le résultat par vous-même',
    howTitle: 'Comment réserver votre place ?',
    steps: [
      { title: 'Envoyez 6 000 DA', desc: 'Via BaridiMob ou RedotPay' },
      { title: 'Envoyez la preuve', desc: 'Capture d\'écran sur WhatsApp' },
      { title: 'On active votre compte', desc: 'Le jour même' },
    ],
    founderTitle: 'Offre d\'ouverture',
    founderDesc: 'Dernier jour — 1 an complet, tout débloqué, prix verrouillé avant le retour du tarif normal ce soir',
    founderPrice: '6 000',
    founderCurrency: 'DA',
    founderPeriod: '/ an',
    founderOldPrice: '12 000 DA',
    founderSavings: 'Économisez 6 000 DA',
    founderFeatures: [
      'Toutes les fonctionnalités incluses',
      'Accès pendant 1 an',
      'Sans frais supplémentaires',
      'Prix verrouillé — ne change pas',
      'Support direct sur WhatsApp',
    ],
    compareTitle: 'Quelle est la différence ?',
    compareTrial: 'Essai gratuit',
    compareTrialDesc: '14 jours, puis vous payez le prix plein',
    compareOffer: 'Offre d\'ouverture',
    compareOfferDesc: '1 an complet, prix verrouillé, 6 000 DA d\'économie',
    compareBest: 'Meilleur choix',
    paymentTitle: 'Payez et réservez votre place',
    paymentSub: 'BaridiMob ou RedotPay, puis envoyez la preuve sur WhatsApp',
    copied: 'Copié',
    copy: 'Copier',
    ctaWhatsapp: 'Envoyer la preuve via WhatsApp',
    askWhatsapp: '💬 J\'ai une question avant de payer',
    heroAsk: '💬 Une question ? Écrivez-nous sur WhatsApp',
    liveStoresTitle: 'Boutiques actives sur SiteDZ — cliquez et voyez par vous-même',
    ccpNote: 'Pas de BaridiMob ? Payez par virement CCP à la poste — écrivez-nous sur WhatsApp pour les détails.',
    guaranteeTitle: 'Garantie 7 jours',
    guaranteeText: 'Essayez la plateforme — si elle ne vous convient pas dans les 7 premiers jours, on vous rembourse intégralement. Sans discussion.',
    faqTitle: 'Questions fréquentes',
    faq: [
      {
        q: 'Comment payer ?',
        a: 'Envoyez 6 000 DA via BaridiMob ou RedotPay, puis envoyez la capture d\'écran du paiement sur WhatsApp. Pas de carte bancaire, pas de complication.',
      },
      {
        q: 'Combien de temps pour l\'activation ?',
        a: 'Le jour même — généralement quelques heures après l\'envoi de la preuve. On vous confirme sur WhatsApp dès que votre compte est actif.',
      },
      {
        q: 'Que se passe-t-il après un an ?',
        a: 'Votre prix est verrouillé — vous renouvelez au même tarif de 6 000 DA, même quand le prix augmente pour les nouveaux. C\'est l\'avantage des 50 premiers.',
      },
      {
        q: 'Je ne suis pas doué en informatique, je peux ?',
        a: 'Aucun souci — choisissez un template prêt, ajoutez photos et prix, et votre boutique est en ligne. Si vous bloquez, le support WhatsApp vous aide directement.',
      },
      {
        q: 'Je peux essayer avant de payer ?',
        a: 'Oui, 14 jours d\'essai gratuit sans rien payer. Mais l\'offre à 6 000 DA/an se termine ce soir à minuit, après quoi l\'abonnement revient à son tarif normal.',
      },
      {
        q: 'Quand se termine l\'offre exactement ?',
        a: 'Ce soir à minuit, heure d\'Alger. Tout paiement reçu avant est activé à 6 000 DA/an ; ensuite le prix repasse à 12 000 DA.',
      },
    ],
    finalCtaTitle: 'Dernier jour — ne le manquez pas',
    finalCtaDesc: 'L\'offre se termine ce soir à minuit, puis le tarif normal revient. Réservez votre place maintenant.',
    finalCtaButton: 'Réservez avant minuit — 6 000 DA',
    stickyPrice: '6 000 DA / an',
    stickyCta: 'Avant minuit',
    footerTag: 'sitedz.com — Plateforme e-commerce pour les vendeurs algériens',
    whatsappMessage: 'Bonjour, j\'ai effectué le virement pour l\'offre d\'ouverture, voici la preuve 👍',
    askWhatsappMessage: 'Bonjour, j\'ai une question sur l\'offre 6000 DA 👋',
    refBanner: '{name} vous a parrainé 🎁 — 500 DA de réduction appliqués à l\'activation',
  },
}

export default function OfferPage() {
  const [copied, setCopied] = useState<string | null>(null)
  const [lang, setLang] = useState<Lang>('ar')
  const [referrerName, setReferrerName] = useState<string | null>(null)
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [showSticky, setShowSticky] = useState(false)
  // null until the first client tick — the server render has no clock to match
  const [msLeft, setMsLeft] = useState<number | null>(null)
  const offerRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)
  // Standard funnel events must fire at most once per pageview, or Ads Manager
  // counts every repeat click as a new conversion step.
  const firedEvents = useRef<Set<string>>(new Set())
  const s = t[lang]
  const isRTL = lang === 'ar'

  // Real scarcity: live count of activated founder-offer sellers
  const seatsTakenRaw = useQuery(api.sellers.getFounderSeatsTaken)
  const seatsTaken = seatsTakenRaw === undefined ? null : Math.min(seatsTakenRaw, TOTAL_SEATS)
  const seatsLeft = seatsTaken === null ? null : TOTAL_SEATS - seatsTaken

  const fontHead = {
    fontFamily: isRTL
      ? 'var(--font-cairo), var(--font-outfit), sans-serif'
      : 'var(--font-outfit), sans-serif',
  }
  const fontNum = { fontFamily: 'var(--font-outfit), sans-serif' }

  // Live countdown to tonight's midnight Algiers cutoff
  useEffect(() => {
    const deadline = getOfferDeadline()
    const tick = () => setMsLeft(Math.max(0, deadline - Date.now()))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const countdown = msLeft === null
    ? null
    : {
        h: Math.floor(msLeft / 3_600_000),
        m: Math.floor((msLeft % 3_600_000) / 60_000),
        s: Math.floor((msLeft % 60_000) / 1000),
      }

  // Capture ?ref=CODE from the share link, persist it for onboarding,
  // and show the discount banner if the code belongs to a real seller
  useEffect(() => {
    const code = captureReferralCodeFromUrl()
    if (!code) return
    fetch(`/api/referral/validate?code=${encodeURIComponent(code)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.valid && data.referrerName) setReferrerName(data.referrerName)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const eventId = generateEventId()
    const params = {
      content_name: 'Founder Offer 6000DA',
      content_category: 'Offer Page',
      value: 6000,
      currency: 'DZD',
    }
    trackEvent('ViewContent', params, eventId)
    sendServerEvent({
      eventName: 'ViewContent',
      eventId,
      sourceUrl: window.location.href,
      customData: params,
    })
  }, [])

  // Sticky CTA: appears once the hero scrolls out, hides while the offer card
  // (which has its own CTA) is on screen
  useEffect(() => {
    const hero = heroRef.current
    const offer = offerRef.current
    if (!hero || !offer) return
    let heroVisible = true
    let offerVisible = false
    const update = () => setShowSticky(!heroVisible && !offerVisible)
    const heroObs = new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; update() })
    const offerObs = new IntersectionObserver(([e]) => { offerVisible = e.isIntersecting; update() })
    heroObs.observe(hero)
    offerObs.observe(offer)
    return () => { heroObs.disconnect(); offerObs.disconnect() }
  }, [])

  const fireStandardOnce = (eventName: string, params: Record<string, unknown>) => {
    if (firedEvents.current.has(eventName)) return
    firedEvents.current.add(eventName)
    const eventId = generateEventId()
    trackEvent(eventName, params, eventId)
    sendServerEvent({
      eventName,
      eventId,
      sourceUrl: window.location.href,
      customData: params,
    })
  }

  // Scroll CTAs only move the visitor down the page — that is engagement, not
  // checkout intent. Custom event keeps it out of the standard funnel columns.
  const handleScrollCtaClick = (placement: string) => {
    trackCustomEvent('OfferCTAClick', {
      content_name: 'Founder Offer 6000DA',
      placement,
    })
  }

  const handleTrialClick = () => {
    fireStandardOnce('Lead', {
      content_name: 'Free Trial Signup',
      content_category: 'Registration',
    })
  }

  // Copying a payment account number is the real "started paying" moment
  const handleCopyPayment = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    setCopied(label)
    setTimeout(() => setCopied(null), 2000)
    fireStandardOnce('InitiateCheckout', {
      content_name: 'Founder Offer 6000DA',
      content_category: 'Direct Purchase',
      value: 6000,
      currency: 'DZD',
    })
  }

  const handleWhatsAppClick = () => {
    fireStandardOnce('Contact', {
      content_name: 'Founder Offer 6000DA',
      content_category: 'WhatsApp Payment Proof',
      value: 6000,
      currency: 'DZD',
    })
  }

  // Pre-sale questions are the same Contact intent — fireStandardOnce dedupes
  // so whichever WhatsApp button is clicked first counts once
  const handleAskWhatsAppClick = () => {
    fireStandardOnce('Contact', {
      content_name: 'Founder Offer 6000DA',
      content_category: 'WhatsApp Pre-sale Question',
      value: 6000,
      currency: 'DZD',
    })
  }

  const whatsappMessage = encodeURIComponent(s.whatsappMessage)
  const whatsappLink = `https://wa.me/${CONTACT.whatsapp}?text=${whatsappMessage}`
  const askWhatsappLink = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(s.askWhatsappMessage)}`

  const storeImages = [
    { src: '/images/stores/store-clothing.jpg', alt: 'Clothing store' },
    { src: '/images/stores/store-watches-dark.jpg', alt: 'Watches store dark' },
    { src: '/images/stores/store-watches-grid.jpg', alt: 'Watches store grid' },
  ]

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="relative min-h-screen bg-[#F5F6FA] overflow-x-hidden">
      {/* Ambient gradient orbs — the glass layer needs something to blur */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-32 -right-24 w-[420px] h-[420px] rounded-full bg-[#F7941D]/25 blur-3xl" />
        <div className="absolute top-[28rem] -left-32 w-[380px] h-[380px] rounded-full bg-[#00AEEF]/20 blur-3xl" />
        <div className="absolute top-[75rem] -right-28 w-[360px] h-[360px] rounded-full bg-[#0054A6]/15 blur-3xl" />
        <div className="absolute bottom-40 -left-24 w-[320px] h-[320px] rounded-full bg-[#F7941D]/15 blur-3xl" />
      </div>

      {/* Language Toggle */}
      <div className="fixed top-3 left-3 z-50">
        <button
          onClick={() => setLang(lang === 'ar' ? 'fr' : 'ar')}
          className="bg-white/60 backdrop-blur-xl border border-white/70 text-slate-700 px-4 py-1.5 rounded-full text-sm font-semibold shadow-[0_4px_16px_rgba(15,23,42,0.08)] hover:bg-white/80 transition-all"
          style={fontNum}
        >
          {lang === 'ar' ? 'FR' : 'عربي'}
        </button>
      </div>

      {/* Top Banner — Founder Offer urgency */}
      <div className="relative z-10 bg-gradient-to-r from-[#F7941D] via-[#fb8c1a] to-[#F7941D] text-center py-2.5 px-4">
        <p className="text-white text-sm font-bold tracking-wide" style={fontHead}>
          {s.topBanner}
        </p>
      </div>

      {/* Referral banner — shown when arriving via a valid referral link */}
      {referrerName && (
        <div className="relative z-10 bg-[#22B14C] text-center py-2.5 px-4">
          <p className="text-white text-sm font-bold" style={fontHead}>
            {s.refBanner.replace('{name}', referrerName)}
          </p>
        </div>
      )}

      <div className="relative z-10 max-w-lg mx-auto px-5 py-10 pb-24">
        {/* ===== Hero ===== */}
        <div ref={heroRef} className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 bg-white/60 backdrop-blur-xl border border-white/70 text-[#F7941D] px-4 py-1.5 rounded-full text-sm font-bold mb-5 shadow-[0_4px_16px_rgba(247,148,29,0.15)]" style={fontHead}>
            <span className="w-1.5 h-1.5 rounded-full bg-[#F7941D] animate-pulse" />
            {s.badge}
          </div>

          <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 leading-[1.15] tracking-tight mb-4" style={fontHead}>
            {s.heroTitle}
          </h1>
          <p className="text-slate-500 text-base leading-relaxed max-w-sm mx-auto mb-6">
            {s.heroDesc}
          </p>

          {/* Price anchor */}
          <div className="flex items-baseline justify-center gap-2.5 mb-6">
            <span className="text-slate-400 text-lg line-through" style={fontNum}>{s.heroOldPrice}</span>
            <span className="text-5xl font-bold bg-gradient-to-r from-[#0054A6] to-[#00AEEF] bg-clip-text text-transparent" style={fontNum}>{s.heroPrice}</span>
            <span className="text-slate-500 text-sm">{s.heroPeriod}</span>
          </div>

          {/* Last-day countdown — the offer closes at midnight Algiers time */}
          <div className="bg-white/60 backdrop-blur-xl border border-[#F7941D]/40 rounded-3xl px-5 py-5 mb-6 shadow-[0_8px_28px_rgba(247,148,29,0.18)]">
            <p className="text-[#F7941D] text-xs font-bold tracking-wide mb-3" style={fontHead}>
              {countdown && countdown.h + countdown.m + countdown.s === 0 ? s.countdownEnded : s.countdownTitle}
            </p>
            <div className="flex items-center justify-center gap-2" dir="ltr">
              {[
                { v: countdown?.h, label: s.countdownHours },
                { v: countdown?.m, label: s.countdownMinutes },
                { v: countdown?.s, label: s.countdownSeconds },
              ].map((unit, i) => (
                <div key={i} className="flex items-center gap-2">
                  {i > 0 && <span className="text-slate-300 text-2xl font-bold pb-4">:</span>}
                  <div className="flex flex-col items-center">
                    <span
                      className="text-3xl font-bold text-slate-900 tabular-nums leading-none"
                      style={fontNum}
                    >
                      {unit.v === undefined ? '--' : String(unit.v).padStart(2, '0')}
                    </span>
                    <span className="text-slate-400 text-[10px] font-semibold mt-1.5">{unit.label}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-slate-500 text-xs leading-relaxed mt-4" style={fontHead}>
              {s.countdownNote}
            </p>
          </div>

          {/* Primary CTA — scrolls to the payment card */}
          <a
            href="#founder-offer"
            onClick={() => handleScrollCtaClick('hero')}
            className="block w-full bg-gradient-to-r from-[#F7941D] to-[#fb7a1e] text-white text-center py-4 rounded-full text-lg font-bold hover:shadow-[0_12px_32px_rgba(247,148,29,0.45)] active:scale-[0.98] transition-all duration-200 shadow-[0_8px_24px_rgba(247,148,29,0.35)] mb-4"
            style={fontHead}
          >
            {s.ctaPrimary}
          </a>

          {/* Trust chips */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
            {s.trustChips.map((chip, i) => (
              <span key={i} className="flex items-center gap-1.5 bg-white/55 backdrop-blur-lg border border-white/70 text-slate-600 text-xs font-semibold px-3 py-1.5 rounded-full shadow-[0_2px_10px_rgba(15,23,42,0.05)]">
                <span className="text-[#22B14C] font-bold">✓</span>
                {chip}
              </span>
            ))}
          </div>

          {/* Hero WhatsApp — contact must not live only deep in the payment card */}
          <a
            href={askWhatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleAskWhatsAppClick}
            className="block w-full bg-white/60 backdrop-blur-xl border border-[#25D366]/50 text-[#128C4A] text-center py-3.5 rounded-full text-sm font-bold mb-4 shadow-[0_4px_16px_rgba(37,211,102,0.15)] hover:bg-white/80 active:scale-[0.98] transition-all duration-200"
            style={fontHead}
          >
            {s.heroAsk}
          </a>

          {/* Secondary CTA — Free Trial (text link) */}
          <a
            href="/signup"
            onClick={handleTrialClick}
            className="inline-block text-slate-500 text-sm underline underline-offset-4 hover:text-[#22B14C] transition-colors"
          >
            {s.ctaTrial}
          </a>
        </div>

        {/* Seats counter — real scarcity from activated sellers */}
        <div className="bg-white/60 backdrop-blur-xl border border-white/70 rounded-3xl px-6 py-5 mb-12 shadow-[0_8px_32px_rgba(15,23,42,0.08)]">
          <div className="flex items-center justify-between gap-3 mb-3">
            <p className="text-[#F7941D] text-xs font-bold leading-snug" style={fontHead}>
              {s.seatsLabel}
            </p>
            <p className="text-slate-900 text-sm font-bold tabular-nums" style={fontNum}>
              <span className="text-2xl">{seatsTaken === null ? '—' : seatsTaken}</span>
              <span className="text-slate-400 text-xs font-semibold"> {s.seatsTaken.replace('{total}', String(TOTAL_SEATS))}</span>
            </p>
          </div>
          <div className="h-2.5 bg-slate-200/70 rounded-full overflow-hidden" dir="ltr">
            <div
              className="h-full bg-gradient-to-r from-[#F7941D] to-[#fb7a1e] rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${seatsTaken === null ? 0 : (seatsTaken / TOTAL_SEATS) * 100}%` }}
            />
          </div>
          {seatsLeft !== null && (
            <p className="text-slate-500 text-xs font-semibold mt-3" style={fontHead}>
              {seatsLeft > 0
                ? s.seatsLeft.replace('{left}', String(seatsLeft))
                : s.seatsFull}
            </p>
          )}
        </div>

        {/* ===== Real Store Screenshots — proof before the pitch ===== */}
        <div className="mb-12">
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight text-center mb-2" style={fontHead}>
            {s.storesTitle}
          </h3>
          <p className="text-slate-500 text-sm text-center mb-6">{s.socialProofDesc}</p>
          <div className="grid grid-cols-3 gap-3 mb-5">
            {storeImages.map((img, i) => (
              <div key={i} className="rounded-2xl overflow-hidden bg-white/60 backdrop-blur-lg border border-white/70 shadow-[0_8px_24px_rgba(15,23,42,0.1)] p-1">
                <Image
                  src={img.src}
                  alt={img.alt}
                  width={200}
                  height={400}
                  className="w-full h-auto object-cover rounded-xl"
                  unoptimized
                />
              </div>
            ))}
          </div>

          {/* Live stores — clickable proof beats screenshots */}
          <p className="text-slate-500 text-xs font-semibold text-center mb-3" style={fontHead}>
            {s.liveStoresTitle}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {[
              { slug: 'lok-luxury', name: 'Lok Luxury' },
              { slug: 'rayanshop', name: 'ريان بوتيك' },
              { slug: 'viking-store', name: 'Viking Store' },
            ].map((store) => (
              <a
                key={store.slug}
                href={`https://www.sitedz.com/${store.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white/70 backdrop-blur-lg border border-white/80 text-[#0054A6] text-xs font-bold px-4 py-2 rounded-full shadow-[0_4px_14px_rgba(15,23,42,0.08)] hover:bg-white hover:shadow-[0_6px_18px_rgba(0,84,166,0.15)] transition-all duration-200"
              >
                🛍️ {store.name} ↗
              </a>
            ))}
          </div>
        </div>

        {/* ===== Pain Points ===== */}
        <div className="bg-white/60 backdrop-blur-xl border border-white/70 rounded-3xl p-7 mb-12 shadow-[0_8px_32px_rgba(15,23,42,0.08)]">
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight text-center mb-6" style={fontHead}>
            {s.problemTitle}
          </h3>
          <ul className="space-y-3.5 mb-6">
            {s.problems.map((problem, i) => (
              <li key={i} className="flex items-center gap-3">
                <span className="flex-shrink-0 w-7 h-7 rounded-full bg-red-50 border border-red-100 flex items-center justify-center text-red-400 text-sm font-bold">✕</span>
                <span className="text-slate-600 text-[15px]">{problem}</span>
              </li>
            ))}
          </ul>
          <div className="text-center">
            <span className="inline-block bg-[#22B14C]/10 border border-[#22B14C]/20 text-[#1a9940] font-bold text-sm px-4 py-2 rounded-full" style={fontHead}>
              {s.problemCta}
            </span>
          </div>
        </div>

        {/* ===== Features Grid ===== */}
        <div className="mb-12">
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight text-center mb-6" style={fontHead}>
            {s.featuresTitle}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {s.features.map((feature, i) => (
              <div key={i} className="bg-white/55 backdrop-blur-lg border border-white/70 rounded-2xl p-5 shadow-[0_4px_20px_rgba(15,23,42,0.06)] hover:bg-white/75 hover:shadow-[0_8px_28px_rgba(15,23,42,0.1)] transition-all duration-300">
                <p className="text-[#0054A6] font-bold text-sm mb-1.5">{feature.title}</p>
                <p className="text-slate-500 text-xs leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ===== How it Works — the actual payment flow ===== */}
        <div className="bg-white/60 backdrop-blur-xl border border-white/70 rounded-3xl p-7 mb-12 shadow-[0_8px_32px_rgba(15,23,42,0.08)]">
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight text-center mb-6" style={fontHead}>
            {s.howTitle}
          </h3>
          <div className="space-y-5">
            {s.steps.map((step, i) => (
              <div key={i} className="flex items-center gap-4">
                <div
                  className="min-w-[44px] h-11 rounded-full bg-gradient-to-br from-[#0054A6] to-[#00AEEF] flex items-center justify-center text-white text-lg font-bold shadow-[0_4px_14px_rgba(0,84,166,0.3)]"
                  style={fontNum}
                >
                  {i + 1}
                </div>
                <div>
                  <p className="text-slate-800 font-bold text-[15px]">{step.title}</p>
                  <p className="text-slate-500 text-sm">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ===== Founder Offer — the centerpiece ===== */}
        <div
          id="founder-offer"
          ref={offerRef}
          className="relative overflow-hidden bg-gradient-to-b from-[#083764] to-[#052442] rounded-[2rem] p-7 mb-12 text-white shadow-[0_24px_64px_rgba(0,84,166,0.35)] border border-white/10 scroll-mt-6"
        >
          {/* Inner glow accents */}
          <div className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-[#00AEEF]/25 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 w-56 h-56 rounded-full bg-[#F7941D]/20 blur-3xl" aria-hidden="true" />
          <div className="relative text-center mb-6">
            <p className="text-[#F7941D] text-xs font-bold tracking-[0.2em] uppercase mb-2">{s.founderTitle}</p>
            <p className="text-white/70 text-sm mb-5">{s.founderDesc}</p>
            <div className="flex items-baseline justify-center gap-1.5 mb-3">
              <span className="text-7xl font-bold text-white tracking-tight" style={fontNum}>
                {s.founderPrice}
              </span>
              <span className="text-2xl font-bold text-white/80">{s.founderCurrency}</span>
              <span className="text-white/50 text-sm">{s.founderPeriod}</span>
            </div>
            <div className="flex items-center justify-center gap-2.5 text-sm">
              <span className="text-white/40 line-through" style={fontNum}>
                {s.founderOldPrice}
              </span>
              <span className="bg-[#22B14C]/90 backdrop-blur-sm text-white px-3 py-1 rounded-full font-bold text-xs shadow-[0_4px_14px_rgba(34,177,76,0.35)]">
                {s.founderSavings}
              </span>
            </div>
          </div>

          {/* Deadline reminder at the point of payment */}
          <div className="relative bg-[#F7941D]/15 border border-[#F7941D]/40 rounded-2xl px-4 py-3 mb-6 text-center">
            <p className="text-[#ffb45c] text-xs font-bold mb-1" style={fontHead}>
              {countdown && countdown.h + countdown.m + countdown.s === 0
                ? s.countdownEnded
                : `${s.countdownTitle} ${countdown === null ? '--:--:--' : `${String(countdown.h).padStart(2, '0')}:${String(countdown.m).padStart(2, '0')}:${String(countdown.s).padStart(2, '0')}`}`}
            </p>
            <p className="text-white/70 text-[11px] leading-relaxed">{s.lastDayStrip}</p>
          </div>

          <ul className="relative space-y-2.5 mb-6">
            {s.founderFeatures.map((f, i) => (
              <li key={i} className="flex items-center gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-[#22B14C]/20 border border-[#22B14C]/40 flex items-center justify-center text-[#4ade80] text-xs font-bold">✓</span>
                <span className="text-white/90 text-sm">{f}</span>
              </li>
            ))}
          </ul>

          {/* Money-back guarantee — kills the "pay a stranger upfront" objection */}
          <div className="relative bg-[#22B14C]/15 backdrop-blur-sm border border-[#22B14C]/35 rounded-2xl p-4 mb-6 flex items-start gap-3">
            <span className="text-[#22B14C] text-2xl leading-none">🛡️</span>
            <div>
              <p className="text-[#7dffa8] font-bold text-sm mb-0.5" style={fontHead}>{s.guaranteeTitle}</p>
              <p className="text-white/80 text-xs leading-relaxed">{s.guaranteeText}</p>
            </div>
          </div>

          {/* Payment Methods */}
          <div className="relative bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5">
            <p className="text-white text-sm font-bold mb-1" style={fontHead}>
              {s.paymentTitle}
            </p>
            <p className="text-white/60 text-xs mb-3">{s.paymentSub}</p>

            {/* BaridiMob */}
            <div className="bg-white/95 backdrop-blur-sm rounded-xl p-3.5 mb-2">
              <p className="text-[#F7941D] font-bold text-xs mb-1.5" style={fontNum}>
                BaridiMob
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-800 text-xs tracking-wide break-all" dir="ltr" style={{ fontFamily: 'monospace' }}>
                  {PAYMENT.baridimob}
                </span>
                <button
                  onClick={() => handleCopyPayment(PAYMENT.baridimob, 'baridimob')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
                    copied === 'baridimob'
                      ? 'bg-[#22B14C] text-white'
                      : 'bg-[#F7941D] text-white hover:bg-[#D35400]'
                  }`}
                >
                  {copied === 'baridimob' ? s.copied : s.copy}
                </button>
              </div>
            </div>

            {/* RedotPay */}
            <div className="bg-white/95 backdrop-blur-sm rounded-xl p-3.5 mb-3">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <p className="text-[#F7941D] font-bold text-xs" style={fontNum}>
                  RedotPay
                </p>
                <span className="bg-[#0054A6] text-white text-xs font-bold px-2 py-0.5 rounded-md" style={fontNum}>
                  21$
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-800 text-xs tracking-wider" dir="ltr" style={{ fontFamily: 'monospace' }}>
                  1402067117
                </span>
                <button
                  onClick={() => handleCopyPayment('1402067117', 'redotpay')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
                    copied === 'redotpay'
                      ? 'bg-[#22B14C] text-white'
                      : 'bg-[#F7941D] text-white hover:bg-[#D35400]'
                  }`}
                >
                  {copied === 'redotpay' ? s.copied : s.copy}
                </button>
              </div>
            </div>

            {/* WhatsApp CTA */}
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleWhatsAppClick}
              className="block w-full bg-gradient-to-r from-[#25D366] to-[#1fbd5c] text-white text-center py-3.5 rounded-full text-sm font-bold shadow-[0_8px_20px_rgba(37,211,102,0.35)] hover:shadow-[0_10px_26px_rgba(37,211,102,0.45)] active:scale-[0.98] transition-all duration-200"
              style={fontHead}
            >
              {s.ctaWhatsapp}
            </a>

            {/* Pre-sale WhatsApp — most visitors haven't paid yet, so this path
                must carry equal visual weight to the proof button */}
            <a
              href={askWhatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleAskWhatsAppClick}
              className="block w-full bg-white/10 backdrop-blur-sm border border-[#25D366]/60 text-white text-center py-3.5 rounded-full text-sm font-bold mt-2.5 hover:bg-white/20 active:scale-[0.98] transition-all duration-200"
              style={fontHead}
            >
              {s.askWhatsapp}
            </a>

            {/* CCP fallback — many buyers have CCP but no BaridiMob app */}
            <a
              href={askWhatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleAskWhatsAppClick}
              className="block text-white/70 text-[11px] leading-relaxed text-center mt-3 underline underline-offset-2 hover:text-white transition-colors"
            >
              {s.ccpNote}
            </a>
          </div>
        </div>

        {/* ===== Comparison — Buy vs Trial ===== */}
        <div className="mb-12">
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight text-center mb-6" style={fontHead}>
            {s.compareTitle}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white/50 backdrop-blur-lg border border-white/70 rounded-2xl p-5 shadow-[0_4px_20px_rgba(15,23,42,0.05)]">
              <p className="text-slate-400 text-xs font-bold uppercase tracking-wide mb-2">{s.compareTrial}</p>
              <p className="text-slate-600 text-sm leading-relaxed">{s.compareTrialDesc}</p>
            </div>
            <div className="bg-white/70 backdrop-blur-xl border-2 border-[#F7941D]/60 rounded-2xl p-5 relative shadow-[0_8px_28px_rgba(247,148,29,0.18)]">
              <div className="absolute -top-2.5 right-4 bg-gradient-to-r from-[#F7941D] to-[#fb7a1e] text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-[0_4px_10px_rgba(247,148,29,0.4)]">
                {s.compareBest}
              </div>
              <p className="text-[#F7941D] text-xs font-bold uppercase tracking-wide mb-2">{s.compareOffer}</p>
              <p className="text-slate-800 text-sm leading-relaxed font-medium">{s.compareOfferDesc}</p>
            </div>
          </div>
        </div>

        {/* ===== FAQ ===== */}
        <div className="mb-12">
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight text-center mb-6" style={fontHead}>
            {s.faqTitle}
          </h3>
          <div className="space-y-2.5">
            {s.faq.map((item, i) => (
              <div key={i} className="bg-white/55 backdrop-blur-lg border border-white/70 rounded-2xl overflow-hidden shadow-[0_4px_16px_rgba(15,23,42,0.05)]">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between gap-3 px-5 py-4 text-start hover:bg-white/60 transition-colors"
                >
                  <span className="text-slate-800 font-bold text-sm" style={fontHead}>{item.q}</span>
                  <span
                    className={`text-[#F7941D] text-lg font-bold flex-shrink-0 transition-transform duration-200 ${
                      openFaq === i ? 'rotate-45' : ''
                    }`}
                    style={fontNum}
                  >
                    +
                  </span>
                </button>
                {openFaq === i && (
                  <p className="px-5 pb-4 text-slate-600 text-sm leading-relaxed">{item.a}</p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ===== Final CTA ===== */}
        <div className="relative overflow-hidden bg-gradient-to-b from-[#083764] to-[#052442] rounded-[2rem] p-8 text-center mb-8 border border-white/10 shadow-[0_24px_64px_rgba(0,84,166,0.3)]">
          <div className="pointer-events-none absolute -top-16 -left-16 w-48 h-48 rounded-full bg-[#F7941D]/25 blur-3xl" aria-hidden="true" />
          <h3 className="relative text-3xl font-bold text-white tracking-tight mb-2" style={fontHead}>
            {s.finalCtaTitle}
          </h3>
          <p className="relative text-white/60 text-sm mb-6">{s.finalCtaDesc}</p>
          <a
            href="#founder-offer"
            onClick={() => handleScrollCtaClick('final')}
            className="relative block w-full bg-gradient-to-r from-[#F7941D] to-[#fb7a1e] text-white text-center py-4 rounded-full text-lg font-bold shadow-[0_8px_24px_rgba(247,148,29,0.4)] hover:shadow-[0_12px_32px_rgba(247,148,29,0.5)] active:scale-[0.98] transition-all duration-200 mb-4"
            style={fontHead}
          >
            {s.finalCtaButton}
          </a>
          <a
            href="/signup"
            onClick={handleTrialClick}
            className="inline-block text-white/70 text-sm underline hover:text-white transition-colors"
          >
            {s.ctaTrial}
          </a>
        </div>

        {/* Footer */}
        <div className="text-center pt-4 pb-8">
          <p className="text-slate-400 text-xs">{s.footerTag}</p>
        </div>
      </div>

      {/* Sticky mobile CTA — visible between hero and offer card */}
      <div
        className={`fixed bottom-0 inset-x-0 z-40 transition-transform duration-300 ${
          showSticky ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className="bg-white/60 backdrop-blur-2xl border-t border-white/70 shadow-[0_-8px_32px_rgba(15,23,42,0.1)] px-5 py-3">
          <div className="max-w-lg mx-auto flex items-center justify-between gap-3" dir={isRTL ? 'rtl' : 'ltr'}>
            <div>
              <p className="text-[#0054A6] font-bold text-base leading-tight" style={fontNum}>{s.stickyPrice}</p>
              <p className="text-slate-400 text-[11px] line-through" style={fontNum}>{s.heroOldPrice}</p>
            </div>
            <a
              href="#founder-offer"
              onClick={() => handleScrollCtaClick('sticky')}
              className="bg-gradient-to-r from-[#F7941D] to-[#fb7a1e] text-white px-7 py-3 rounded-full text-sm font-bold shadow-[0_8px_20px_rgba(247,148,29,0.4)] active:scale-[0.98] transition-all duration-200 whitespace-nowrap"
              style={fontHead}
            >
              {s.stickyCta}
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
