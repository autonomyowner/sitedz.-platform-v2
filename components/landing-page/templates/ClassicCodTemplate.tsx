'use client'

import { useEffect } from 'react'
import { useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import { localText, Language } from '@/lib/translations'
import { getR2PublicUrl } from '@/lib/r2'
import LandingPageOrderForm from '../LandingPageOrderForm'
import StickyOrderBar from '../StickyOrderBar'

// ============================================================
// CLASSIC COD TEMPLATE
// Faithful clone of the high-converting Algerian COD landing page:
// mobile-first single column, urgency strip, stacked full-width
// real product images, big strikethrough price, repeated buy-now
// CTAs, simple trust row, embedded order form.
//
// Forced light scheme (white bg / dark text) — that minimal look
// IS the style. CTA + price use the storefront accent so the
// seller's brand still shows.
// ============================================================

interface ClassicCodTemplateProps {
  page: {
    pageId: string
    content: {
      headline: string
      subheadline: string
      ctaText: string
      urgencyText?: string
      productDescription: string
      socialProof?: string
      deliveryTo58?: boolean
      freeDelivery?: boolean
      returnsAccepted?: boolean
    }
    design: {
      primaryColor: string
      accentColor: string
      backgroundColor: string
      textColor: string
    }
  }
  product: {
    _id: Id<'products'>
    name: string
    price: number
    salePrice?: number
    imageKeys: string[]
    sizes: string[]
    colors: string[]
    stock: number
    status: string
  }
  storefront: {
    _id: Id<'storefronts'>
    slug: string
    boutiqueName: string
    sellerId: Id<'sellers'>
    metaPixelId?: string
    logoKey?: string
    theme?: { primaryColor: string; accentColor: string }
    colors?: {
      primary: string
      accent: string
      background: string
      text: string
      headerBg: string
      footerBg: string
    }
  }
  language: Language
  isRTL: boolean
}

// Fixed light palette — the classic look is defined by white/minimal
const BG = '#ffffff'
const TEXT = '#1a1a1a'
const MUTED = '#6b7280'
const SUBTLE = '#9ca3af'
const BORDER = 'rgba(0,0,0,0.10)'
const SECTION_BG = '#f8fafc'

function classicTrustBadges(
  content: ClassicCodTemplateProps['page']['content'],
  language: Language
): string[] {
  const badges: string[] = []
  badges.push(localText(language, { ar: 'الدفع عند الاستلام', en: 'Cash on Delivery', fr: 'Paiement a la livraison' }))
  badges.push(localText(language, { ar: 'شحن لكل الولايات', en: 'Shipping to all wilayas', fr: 'Livraison toutes wilayas' }))
  badges.push(localText(language, { ar: 'ضمان 100%', en: '100% Guarantee', fr: 'Garantie 100%' }))
  badges.push(localText(language, { ar: 'خدمة الزبائن', en: 'Customer Service', fr: 'Service client' }))
  if (content.freeDelivery) {
    badges[1] = localText(language, { ar: 'توصيل مجاني', en: 'Free Delivery', fr: 'Livraison gratuite' })
  }
  return badges
}

export default function ClassicCodTemplate({
  page,
  product,
  storefront,
  language,
  isRTL,
}: ClassicCodTemplateProps) {
  const { content } = page
  const incrementViews = useMutation(api.landingPages.incrementViewCount)

  useEffect(() => {
    incrementViews({ pageId: page.pageId })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const accent = storefront.colors?.accent || page.design.accentColor || '#F7941D'
  const logoUrl = storefront.logoKey ? getR2PublicUrl(storefront.logoKey) : null

  const hasDiscount = product.salePrice !== undefined && product.salePrice < product.price
  const discountPercent = hasDiscount
    ? Math.round(((product.price - product.salePrice!) / product.price) * 100)
    : 0
  const displayPrice = hasDiscount ? product.salePrice! : product.price

  const images = product.imageKeys.map((k) => getR2PublicUrl(k))
  const trustBadges = classicTrustBadges(content, language)

  const scrollToOrder = () => {
    document.getElementById('order-form')?.scrollIntoView({ behavior: 'smooth' })
  }

  const urgencyLabel =
    content.urgencyText ||
    localText(language, { ar: 'عرض محدود', en: 'Limited Offer', fr: 'Offre limitee' })
  const codLine = localText(language, {
    ar: 'شحن متوفر جميع الولايات والدفع عند الاستلام',
    en: 'Delivery to all wilayas — cash on delivery',
    fr: 'Livraison toutes wilayas — paiement a la livraison',
  })
  const buyNow =
    content.ctaText ||
    localText(language, { ar: 'اشتري الآن', en: 'Buy Now', fr: 'Acheter' })

  const CtaButton = ({ className = '' }: { className?: string }) => (
    <button
      onClick={scrollToOrder}
      className={`w-full py-4 rounded-xl text-white font-bold text-lg tracking-wide transition-transform duration-200 hover:scale-[1.01] active:scale-[0.98] ${className}`}
      style={{ backgroundColor: accent, boxShadow: `0 8px 24px ${accent}40` }}
    >
      {buyNow}
    </button>
  )

  return (
    <div className="min-h-screen" dir={isRTL ? 'rtl' : 'ltr'} style={{ backgroundColor: BG, color: TEXT }}>
      {/* === URGENCY STRIP === */}
      <div className="py-3 px-4 text-center" style={{ backgroundColor: accent }}>
        <p className="text-white font-bold text-sm sm:text-base tracking-wide">⚡ {urgencyLabel}</p>
        <p className="text-white/90 text-xs sm:text-sm mt-0.5">{codLine}</p>
      </div>

      {/* === MINIMAL HEADER === */}
      <header className="py-4 border-b" style={{ borderColor: BORDER }}>
        <div className="max-w-2xl mx-auto px-4 flex items-center justify-center gap-2.5">
          {logoUrl ? (
            <img src={logoUrl} alt={storefront.boutiqueName} className="w-8 h-8 rounded-full object-cover" />
          ) : (
            <span className="text-xl font-bold" style={{ color: TEXT }}>
              {storefront.boutiqueName.charAt(0)}
            </span>
          )}
          <span className="text-sm font-semibold tracking-wide" style={{ color: TEXT }}>
            {storefront.boutiqueName}
          </span>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        {/* === STACKED PRODUCT IMAGES === */}
        {images.length > 0 && (
          <div className="pt-6 space-y-4">
            {images.map((img, i) => (
              <div
                key={i}
                className="relative w-full rounded-2xl overflow-hidden"
                style={{ border: `1px solid ${BORDER}` }}
              >
                <img src={img} alt={`${product.name} ${i + 1}`} className="w-full h-auto object-cover" />
                {i === 0 && hasDiscount && (
                  <div
                    className="absolute top-4 px-3 py-1.5 rounded-full text-white font-bold text-sm"
                    style={{ backgroundColor: accent, [isRTL ? 'left' : 'right']: '1rem' }}
                  >
                    -{discountPercent}%
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* === NAME + PRICE === */}
        <div className="pt-7">
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight" style={{ color: TEXT }}>
            {content.headline || product.name}
          </h1>
          {content.subheadline && (
            <p className="mt-2 text-base" style={{ color: MUTED }}>{content.subheadline}</p>
          )}

          <div className="mt-4 flex items-center gap-3 flex-wrap">
            <span className="text-3xl sm:text-4xl font-extrabold" style={{ color: accent }}>
              {displayPrice.toLocaleString()} DZD
            </span>
            {hasDiscount && (
              <>
                <span className="text-xl line-through" style={{ color: SUBTLE }}>
                  {product.price.toLocaleString()} DZD
                </span>
                <span
                  className="px-2.5 py-1 rounded-lg text-xs font-bold"
                  style={{ backgroundColor: `${accent}1a`, color: accent }}
                >
                  -{discountPercent}%
                </span>
              </>
            )}
          </div>

          {content.socialProof && (
            <p className="mt-3 text-sm" style={{ color: MUTED }}>{content.socialProof}</p>
          )}
        </div>

        {/* === CTA #1 === */}
        <div className="pt-6">
          <CtaButton />
        </div>
      </div>

      {/* === TRUST ROW === */}
      <div className="mt-8 py-5" style={{ backgroundColor: SECTION_BG, borderTop: `1px solid ${BORDER}`, borderBottom: `1px solid ${BORDER}` }}>
        <div className="max-w-2xl mx-auto px-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {trustBadges.map((text, i) => (
              <div key={i} className="flex flex-col items-center text-center gap-1.5">
                <svg className="w-6 h-6" viewBox="0 0 20 20" fill="none" stroke={accent} strokeWidth="1.8">
                  <path d="M7.5 10.5l2 2 4-4.5" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="10" cy="10" r="7.5" />
                </svg>
                <span className="text-xs font-medium leading-tight" style={{ color: TEXT }}>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* === DESCRIPTION === */}
      {content.productDescription && (
        <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-8">
          <p className="text-base leading-relaxed whitespace-pre-line" style={{ color: '#374151' }}>
            {content.productDescription}
          </p>

          {/* === CTA #2 === */}
          <div className="pt-6">
            <CtaButton />
          </div>
        </div>
      )}

      {/* === ORDER FORM === */}
      <div className="max-w-lg mx-auto px-4 sm:px-6 pt-10 pb-16">
        <LandingPageOrderForm
          product={product}
          storefront={storefront}
          pageId={page.pageId}
          design={{ primaryColor: page.design.primaryColor, accentColor: accent, backgroundColor: BG, textColor: TEXT }}
          ctaText={buyNow}
        />
      </div>

      {/* === FOOTER === */}
      <footer className="border-t py-6" style={{ borderColor: BORDER, backgroundColor: SECTION_BG }}>
        <div className="max-w-2xl mx-auto px-4 text-center">
          <p className="text-xs" style={{ color: SUBTLE }}>
            &copy; {new Date().getFullYear()} {storefront.boutiqueName} —{' '}
            {localText(language, { ar: 'الجزائر', en: 'Algeria', fr: 'Algerie' })}
          </p>
        </div>
      </footer>

      {/* === STICKY MOBILE CTA === */}
      <StickyOrderBar
        price={product.price}
        salePrice={product.salePrice}
        ctaText={buyNow}
        accentColor={accent}
        onOrderClick={scrollToOrder}
      />
    </div>
  )
}
