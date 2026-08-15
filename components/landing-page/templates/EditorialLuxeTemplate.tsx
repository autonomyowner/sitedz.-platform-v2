'use client'

import { localText } from '@/lib/translations'
import { getR2PublicUrl } from '@/lib/r2'
import LandingPageOrderForm from '../LandingPageOrderForm'
import StickyOrderBar from '../StickyOrderBar'
import { TemplateProps } from './types'

// ============================================================
// EDITORIAL LUXE TEMPLATE  (templateType: 'editorial')
// Magazine layout: cream palette, oversized serif display type,
// gold hairlines, full-bleed product image, a spec/detail list,
// trust stats and a minimal underline-style order form. Built for
// perfume / jewellery / premium goods.
// Serif (Bodoni Moda) is Latin-only — Arabic falls back to Cairo.
// ============================================================

const CREAM = '#f4efe6'
const INK = '#1c1813'
const GOLD = '#9a8f6f'
const HAIR = '#c7bca6'
const STONE = '#5a5347'

export default function EditorialLuxeTemplate({ page, product, storefront, language, isRTL }: TemplateProps) {
  const { content } = page

  const serif = language === 'ar'
    ? "var(--font-cairo), sans-serif"
    : "var(--font-bodoni), Georgia, 'Times New Roman', serif"

  const hasDiscount = product.salePrice !== undefined && product.salePrice < product.price
  const displayPrice = hasDiscount ? product.salePrice! : product.price

  const heroImg = product.imageKeys[0] ? getR2PublicUrl(product.imageKeys[0]) : null
  const details = content.featureBullets.filter((b) => b.title || b.description)

  const scrollToOrder = () => document.getElementById('order-form')?.scrollIntoView({ behavior: 'smooth' })

  const reserve = content.ctaText || localText(language, { ar: 'احجز نسختك', en: 'Reserve yours', fr: 'Réservez le vôtre' })

  const stats = [
    { v: '100%', l: localText(language, { ar: 'أصلي', en: 'Authentic', fr: 'Authentique' }) },
    { v: '24/7', l: localText(language, { ar: 'خدمة', en: 'Support', fr: 'Service' }) },
    { v: '58', l: localText(language, { ar: 'ولاية', en: 'Wilayas', fr: 'Wilayas' }) },
  ]

  return (
    <div className="min-h-screen" dir={isRTL ? 'rtl' : 'ltr'} style={{ backgroundColor: CREAM, color: INK }}>
      {/* === HEADER === */}
      <header className="py-5 border-b" style={{ borderColor: '#e1d8c7' }}>
        <div className="max-w-2xl mx-auto px-6 flex items-center justify-center gap-2.5">
          {storefront.logoKey && (
            <img src={getR2PublicUrl(storefront.logoKey)} alt={storefront.boutiqueName} className="w-7 h-7 rounded-full object-cover" />
          )}
          <span className="text-base sm:text-lg" style={{ fontFamily: serif, letterSpacing: '0.22em', color: INK }}>
            {storefront.boutiqueName.toUpperCase()}
          </span>
        </div>
      </header>

      {/* === EDITORIAL HERO === */}
      <section className="px-6 pt-9 pb-6 text-center">
        <div className="max-w-2xl mx-auto">
          {content.urgencyText ? (
            <span className="text-[11px]" style={{ fontFamily: 'var(--font-outfit)', letterSpacing: '0.3em', color: GOLD }}>{content.urgencyText}</span>
          ) : (
            <span className="text-[11px]" style={{ fontFamily: 'var(--font-outfit)', letterSpacing: '0.3em', color: GOLD }}>
              {localText(language, { ar: 'مجموعة حصرية', en: 'Exclusive collection', fr: 'Collection exclusive' })}
            </span>
          )}
          <h1 className="mt-3.5 leading-[0.95]" style={{ fontFamily: serif, fontSize: 'clamp(2.4rem, 11vw, 3.5rem)', color: INK, letterSpacing: '-0.01em' }}>
            {content.headline || product.name}
          </h1>
          <div className="mx-auto mt-4" style={{ width: 46, height: 1, backgroundColor: HAIR }} />
          {content.subheadline && (
            <p className="mt-4 mx-auto text-[15px] leading-relaxed" style={{ color: STONE, maxWidth: 320 }}>{content.subheadline}</p>
          )}
        </div>
      </section>

      {/* === FULL-BLEED PRODUCT IMAGE === */}
      {heroImg && (
        <div className="my-1.5" style={{ background: 'linear-gradient(170deg,#2a241d,#15110c)' }}>
          <img src={heroImg} alt={product.name} className="w-full object-cover" style={{ maxHeight: 460 }} />
        </div>
      )}

      {/* === COMPOSITION / DETAILS (only when present) === */}
      {details.length > 0 && (
        <section className="px-6 pt-8">
          <div className="max-w-xl mx-auto">
            <h2 className="text-center mb-4" style={{ fontFamily: serif, fontSize: 'clamp(1.4rem, 6vw, 1.6rem)', color: INK }}>
              {localText(language, { ar: 'التفاصيل', en: 'The Details', fr: 'Les Détails' })}
            </h2>
            <div className="flex flex-col">
              {details.map((d, i) => (
                <div key={i} className="flex items-center justify-between gap-4 py-3" style={{ borderBottom: i < details.length - 1 ? `1px solid #e1d8c7` : 'none' }}>
                  <span className="text-[11px] flex-shrink-0" style={{ fontFamily: 'var(--font-outfit)', letterSpacing: '0.18em', color: GOLD, textTransform: 'uppercase' }}>{d.title}</span>
                  <span className="text-[15px]" style={{ fontFamily: serif, color: INK, textAlign: isRTL ? 'left' : 'right' }}>{d.description}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* === DESCRIPTION === */}
      {content.productDescription && (
        <section className="px-6 pt-8">
          <div className="max-w-xl mx-auto">
            <p className="text-[15px] leading-[1.7] whitespace-pre-line text-center" style={{ color: STONE }}>{content.productDescription}</p>
          </div>
        </section>
      )}

      {/* === PRICE + CTA === */}
      <section className="px-6 pt-9 text-center">
        <div className="max-w-xl mx-auto">
          <div className="text-[12px]" style={{ fontFamily: 'var(--font-outfit)', letterSpacing: '0.1em', color: GOLD }}>
            {localText(language, { ar: 'ابتداء من', en: 'From', fr: 'À partir de' })}
          </div>
          <div className="mt-1 flex items-baseline justify-center gap-3 flex-wrap">
            <span style={{ fontFamily: serif, fontSize: 'clamp(2rem, 8vw, 2.4rem)', color: INK }}>
              {displayPrice.toLocaleString()} <span className="text-lg" style={{ fontFamily: 'var(--font-outfit)', color: GOLD }}>DZD</span>
            </span>
            {hasDiscount && <span className="text-base line-through" style={{ color: HAIR }}>{product.price.toLocaleString()}</span>}
          </div>
          <button
            onClick={scrollToOrder}
            className="mt-5 w-full text-[13px] py-4 transition-opacity duration-200 hover:opacity-90"
            style={{ backgroundColor: INK, color: CREAM, fontFamily: 'var(--font-outfit)', letterSpacing: '0.12em', borderRadius: 2 }}
          >
            {reserve.toUpperCase()}
          </button>
          <p className="mt-3 text-[11.5px]" style={{ color: GOLD }}>
            {localText(language, { ar: 'الدفع عند الاستلام · توصيل لكل 58 ولاية', en: 'Cash on delivery · shipping to all 58 wilayas', fr: 'Paiement à la livraison · 58 wilayas' })}
          </p>
        </div>
      </section>

      {/* === TRUST STATS === */}
      <section className="mt-9 py-6 px-6" style={{ backgroundColor: '#ece5d8' }}>
        <div className="max-w-xl mx-auto flex items-stretch justify-between text-center">
          {stats.map((s, i) => (
            <div key={i} className="flex-1 flex flex-col items-center" style={{ borderInlineStart: i > 0 ? `1px solid #d6cab4` : 'none' }}>
              <div style={{ fontFamily: serif, fontSize: '1.3rem', color: INK }}>{s.v}</div>
              <div className="mt-1 text-[10px]" style={{ fontFamily: 'var(--font-outfit)', letterSpacing: '0.1em', color: GOLD, textTransform: 'uppercase' }}>{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* === ORDER FORM === */}
      <section className="px-6 pt-9 pb-16">
        <div className="max-w-lg mx-auto">
          <h2 className="text-center mb-5" style={{ fontFamily: serif, fontSize: '1.5rem', color: INK }}>
            {localText(language, { ar: 'سجّل طلبك', en: 'Place your order', fr: 'Passez commande' })}
          </h2>
          <LandingPageOrderForm
            product={product}
            storefront={storefront}
            pageId={page.pageId}
            design={{ primaryColor: INK, accentColor: INK, backgroundColor: CREAM, textColor: INK }}
            ctaText={reserve}
          />
        </div>
      </section>

      {/* === FOOTER === */}
      <footer className="py-7 px-6 border-t" style={{ borderColor: '#e1d8c7' }}>
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-[11px]" style={{ fontFamily: 'var(--font-outfit)', letterSpacing: '0.12em', color: GOLD }}>
            {storefront.boutiqueName.toUpperCase()} · {localText(language, { ar: 'الجزائر', en: 'ALGERIA', fr: 'ALGÉRIE' })} · {new Date().getFullYear()}
          </p>
        </div>
      </footer>

      <StickyOrderBar price={product.price} salePrice={product.salePrice} ctaText={reserve} accentColor={INK} onOrderClick={scrollToOrder} />
    </div>
  )
}
