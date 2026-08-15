'use client'

import { localText } from '@/lib/translations'
import { getR2PublicUrl } from '@/lib/r2'
import LandingPageOrderForm from '../LandingPageOrderForm'
import StickyOrderBar from '../StickyOrderBar'
import { TemplateProps } from './types'

// ============================================================
// PREMIUM LIFESTYLE TEMPLATE  (templateType: 'lifestyle-hero')
// Soft pastel gradient hero with a floating product card, an
// overlapping price+CTA card, benefit rows, optional testimonial,
// a small gallery and a guarantee strip. Light, airy, premium —
// tuned for beauty / skincare / fashion.
// Brand accent drives every highlight so it adapts to any store.
// ============================================================

const BG = '#ffffff'
const TEXT = '#1a1a1a'
const MUTED = '#5b6470'
const SUBTLE = '#9ca3af'

export default function LifestyleHeroTemplate({ page, product, storefront, language, isRTL }: TemplateProps) {
  const { content } = page

  const accent = storefront.colors?.accent || page.design.accentColor || '#0a7a5f'
  const logoUrl = storefront.logoKey ? getR2PublicUrl(storefront.logoKey) : null

  const hasDiscount = product.salePrice !== undefined && product.salePrice < product.price
  const displayPrice = hasDiscount ? product.salePrice! : product.price

  const heroImg = product.imageKeys[0] ? getR2PublicUrl(product.imageKeys[0]) : null
  const galleryImgs = product.imageKeys.slice(1, 3).map((k) => getR2PublicUrl(k))
  const bullets = content.featureBullets.filter((b) => b.title || b.description)

  const scrollToOrder = () => document.getElementById('order-form')?.scrollIntoView({ behavior: 'smooth' })

  const buyNow = content.ctaText || localText(language, { ar: 'اطلب الآن', en: 'Shop Now', fr: 'Commander' })
  const inStock = localText(language, { ar: 'متوفر · يتبعت اليوم', en: 'In stock · ships today', fr: 'En stock · expédié aujourd’hui' })

  return (
    <div className="min-h-screen" dir={isRTL ? 'rtl' : 'ltr'} style={{ backgroundColor: BG, color: TEXT }}>
      {/* === HERO === */}
      <section
        className="relative px-5 pt-5 pb-12 sm:px-8"
        style={{ background: `linear-gradient(165deg, ${accent}1f 0%, ${accent}10 55%, ${accent}0a 100%)` }}
      >
        <div className="max-w-2xl mx-auto">
          {/* brand chip */}
          <div className="flex items-center justify-between">
            <div
              className="flex items-center gap-2 rounded-full py-1.5 ps-1.5 pe-3.5"
              style={{ backgroundColor: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.7)' }}
            >
              {logoUrl ? (
                <img src={logoUrl} alt={storefront.boutiqueName} className="w-6 h-6 rounded-full object-cover" />
              ) : (
                <span className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: accent }}>
                  {storefront.boutiqueName.charAt(0)}
                </span>
              )}
              <span className="text-sm font-semibold" style={{ color: TEXT }}>{storefront.boutiqueName}</span>
            </div>
          </div>

          {/* floating product */}
          <div className="flex items-center justify-center py-7">
            {heroImg ? (
              <div
                className="lp-floaty rounded-3xl overflow-hidden"
                style={{
                  width: 'min(70%, 240px)',
                  aspectRatio: '3 / 4',
                  background: 'rgba(255,255,255,0.6)',
                  backdropFilter: 'blur(4px)',
                  border: '1px solid rgba(255,255,255,0.8)',
                  boxShadow: '0 30px 50px -18px rgba(20,40,60,0.3)',
                }}
              >
                <img src={heroImg} alt={product.name} className="w-full h-full object-cover" />
              </div>
            ) : null}
          </div>

          {/* headline */}
          <h1 className="font-bold leading-[1.08]" style={{ fontSize: 'clamp(1.7rem, 6vw, 2.2rem)', letterSpacing: '-0.02em', color: TEXT }}>
            {content.headline || product.name}
          </h1>
          {content.subheadline && (
            <p className="mt-2.5 text-base leading-relaxed" style={{ color: MUTED }}>{content.subheadline}</p>
          )}
        </div>
      </section>

      {/* === OVERLAPPING PRICE + CTA CARD === */}
      <div className="px-5 sm:px-8 relative z-10" style={{ marginTop: '-1.5rem' }}>
        <div
          className="max-w-2xl mx-auto rounded-2xl bg-white p-4 sm:p-5 flex items-center justify-between gap-3 flex-wrap"
          style={{ boxShadow: '0 14px 34px -12px rgba(20,40,60,0.22)' }}
        >
          <div>
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-2xl sm:text-3xl font-extrabold" style={{ color: accent }}>{displayPrice.toLocaleString()} DZD</span>
              {hasDiscount && <span className="text-base line-through" style={{ color: SUBTLE }}>{product.price.toLocaleString()}</span>}
            </div>
            <span className="text-xs font-medium mt-0.5 block" style={{ color: '#22B14C' }}>{inStock}</span>
          </div>
          <button
            onClick={scrollToOrder}
            className="rounded-xl text-white font-bold text-sm px-5 py-3 whitespace-nowrap transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
            style={{ backgroundColor: accent, boxShadow: `0 8px 18px ${accent}52` }}
          >
            {buyNow}
          </button>
        </div>
      </div>

      {/* === BENEFITS (only when present) === */}
      {bullets.length > 0 && (
        <section className="px-5 sm:px-8 pt-8">
          <div className="max-w-2xl mx-auto flex flex-col gap-4">
            {bullets.map((b, i) => (
              <div key={i} className="flex items-center gap-3.5">
                <div className="w-11 h-11 flex-shrink-0 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${accent}16` }}>
                  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l4 4 10-11" />
                  </svg>
                </div>
                <div>
                  <div className="font-bold text-[15px]" style={{ color: TEXT }}>{b.title}</div>
                  {b.description && <div className="text-[13px] leading-snug" style={{ color: MUTED }}>{b.description}</div>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* === DESCRIPTION === */}
      {content.productDescription && (
        <section className="px-5 sm:px-8 pt-8">
          <div className="max-w-2xl mx-auto">
            <p className="text-base leading-relaxed whitespace-pre-line" style={{ color: '#374151' }}>{content.productDescription}</p>
          </div>
        </section>
      )}

      {/* === TESTIMONIAL (only when present) === */}
      {content.testimonial?.text && (
        <section className="px-5 sm:px-8 pt-8">
          <div className="max-w-2xl mx-auto rounded-2xl p-5" style={{ backgroundColor: `${accent}0d` }}>
            <div className="text-[#F7941D] text-sm mb-2">★★★★★</div>
            <p className="text-[15px] italic leading-relaxed" style={{ color: '#374151' }}>“{content.testimonial.text}”</p>
            <div className="flex items-center gap-2.5 mt-3">
              <span className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: accent }}>
                {content.testimonial.author?.charAt(0) || '★'}
              </span>
              <div>
                <div className="text-xs font-bold" style={{ color: TEXT }}>{content.testimonial.author}</div>
                {content.testimonial.location && <div className="text-[11px]" style={{ color: SUBTLE }}>{content.testimonial.location}</div>}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* === GALLERY (only when extra images) === */}
      {galleryImgs.length > 0 && (
        <section className="px-5 sm:px-8 pt-8">
          <div className="max-w-2xl mx-auto grid grid-cols-2 gap-3">
            {galleryImgs.map((img, i) => (
              <div key={i} className="aspect-square rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(0,0,0,0.06)' }}>
                <img src={img} alt={`${product.name} ${i + 2}`} className="w-full h-full object-cover" loading="lazy" decoding="async" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* === GUARANTEE STRIP === */}
      <section className="mt-8 px-5 sm:px-8 py-4" style={{ backgroundColor: '#eafaf0' }}>
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <svg className="w-6 h-6 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="#22B14C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
            <path d="M9 11.5l2 2 4-4.5" />
          </svg>
          <div>
            <div className="font-bold text-[13px]" style={{ color: '#157a36' }}>
              {content.guaranteeText || localText(language, { ar: 'ضمان استرجاع الدراهم', en: 'Money-back guarantee', fr: 'Satisfait ou remboursé' })}
            </div>
            <div className="text-[12px]" style={{ color: '#3f8f57' }}>
              {localText(language, { ar: 'ما عجبكش؟ ترجعو بلاش بلا قلق', en: 'Not happy? Return it free, no questions.', fr: 'Pas convaincu ? Retour gratuit, sans souci.' })}
            </div>
          </div>
        </div>
      </section>

      {/* === ORDER FORM === */}
      <section className="px-5 sm:px-8 pt-10 pb-16">
        <div className="max-w-lg mx-auto">
          <LandingPageOrderForm
            product={product}
            storefront={storefront}
            pageId={page.pageId}
            design={{ primaryColor: page.design.primaryColor, accentColor: accent, backgroundColor: BG, textColor: TEXT }}
            ctaText={buyNow}
          />
        </div>
      </section>

      {/* === FOOTER === */}
      <footer className="border-t py-6" style={{ borderColor: 'rgba(0,0,0,0.08)' }}>
        <div className="max-w-2xl mx-auto px-5 text-center">
          <p className="text-xs" style={{ color: SUBTLE }}>
            &copy; {new Date().getFullYear()} {storefront.boutiqueName} — {localText(language, { ar: 'الجزائر', en: 'Algeria', fr: 'Algérie' })}
          </p>
        </div>
      </footer>

      <StickyOrderBar price={product.price} salePrice={product.salePrice} ctaText={buyNow} accentColor={accent} onOrderClick={scrollToOrder} />
    </div>
  )
}
