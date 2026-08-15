'use client'

import { localText } from '@/lib/translations'
import { getR2PublicUrl } from '@/lib/r2'
import LandingPageOrderForm from '../LandingPageOrderForm'
import StickyOrderBar from '../StickyOrderBar'
import { TemplateProps } from './types'

// ============================================================
// DARK SPOTLIGHT TEMPLATE  (templateType: 'product-spotlight')
// Black theme with a neon glow spotlight (accent), spec chips,
// bright price, accent CTA and feature rows. Built for
// electronics / gadgets / sports. The reused order form is fed a
// dark bg + light text so it inverts to match.
// ============================================================

const BG = '#0a0a0a'
const PANEL = '#141414'
const BORDER = '#1f1f1f'
const TEXT = '#ffffff'
const MUTED = '#9aa0a8'
const SUBTLE = '#5a5f68'

export default function DarkSpotlightTemplate({ page, product, storefront, language, isRTL }: TemplateProps) {
  const { content } = page

  const accent = storefront.colors?.accent || page.design.accentColor || '#00AEEF'

  const hasDiscount = product.salePrice !== undefined && product.salePrice < product.price
  const savings = hasDiscount ? product.price - product.salePrice! : 0
  const displayPrice = hasDiscount ? product.salePrice! : product.price

  const heroImg = product.imageKeys[0] ? getR2PublicUrl(product.imageKeys[0]) : null
  const bullets = content.featureBullets.filter((b) => b.title || b.description)
  const chips = bullets.slice(0, 3)
  const rows = bullets.slice(3)

  const scrollToOrder = () => document.getElementById('order-form')?.scrollIntoView({ behavior: 'smooth' })

  const buyNow = content.ctaText || localText(language, { ar: 'اطلب الآن', en: 'Buy now', fr: 'Acheter' })

  return (
    <div className="min-h-screen" dir={isRTL ? 'rtl' : 'ltr'} style={{ backgroundColor: BG, color: TEXT }}>
      {/* === HEADER === */}
      <header className="flex items-center justify-between px-5 sm:px-8 py-4">
        <div className="flex items-center gap-2">
          {storefront.logoKey ? (
            <img src={getR2PublicUrl(storefront.logoKey)} alt={storefront.boutiqueName} className="w-7 h-7 rounded-full object-cover" />
          ) : null}
          <span className="font-bold text-[15px]" style={{ color: TEXT, letterSpacing: '0.04em' }}>{storefront.boutiqueName}</span>
        </div>
        <span className="text-[10px] font-semibold" style={{ letterSpacing: '0.16em', color: accent }}>
          {localText(language, { ar: 'إصدار جديد', en: 'NEW RELEASE', fr: 'NOUVEAUTÉ' })}
        </span>
      </header>

      {/* === HERO SPOTLIGHT === */}
      <section className="relative overflow-hidden px-5 sm:px-8 pt-3 pb-8 text-center">
        <div
          className="lp-glowpulse absolute rounded-full pointer-events-none"
          style={{ top: 70, left: '50%', transform: 'translateX(-50%)', width: 240, height: 240, backgroundColor: accent, filter: 'blur(70px)', opacity: 0.4 }}
        />
        <div className="relative max-w-2xl mx-auto">
          <h1 className="font-extrabold leading-[1.05]" style={{ fontSize: 'clamp(1.9rem, 8vw, 2.4rem)', letterSpacing: '-0.02em', color: TEXT }}>
            {content.headline || product.name}
          </h1>
          {content.subheadline && <p className="mt-2.5 text-sm sm:text-base" style={{ color: MUTED }}>{content.subheadline}</p>}

          {heroImg && (
            <div className="mt-6 flex items-center justify-center">
              <div
                className="rounded-3xl overflow-hidden"
                style={{
                  width: 'min(78%, 280px)',
                  aspectRatio: '1 / 1',
                  border: `1px solid ${accent}59`,
                  boxShadow: `0 0 50px -6px ${accent}73 inset, 0 24px 50px -16px ${accent}59`,
                }}
              >
                <img src={heroImg} alt={product.name} className="w-full h-full object-cover" />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* === SPEC CHIPS (only when present) === */}
      {chips.length > 0 && (
        <section className="px-5 sm:px-8">
          <div className="max-w-2xl mx-auto grid gap-2.5" style={{ gridTemplateColumns: `repeat(${chips.length}, minmax(0, 1fr))` }}>
            {chips.map((c, i) => (
              <div key={i} className="rounded-xl text-center px-2 py-3" style={{ border: `1px solid ${accent}4d`, backgroundColor: `${accent}0d` }}>
                <div className="font-extrabold text-[17px]" style={{ color: accent }}>{c.title}</div>
                {c.description && <div className="mt-0.5 text-[9.5px]" style={{ color: MUTED }}>{c.description}</div>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* === PRICE === */}
      <section className="px-5 sm:px-8 pt-7 text-center">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-baseline justify-center gap-3 flex-wrap">
            <span className="font-extrabold" style={{ fontSize: 'clamp(2rem, 9vw, 2.4rem)', color: TEXT, letterSpacing: '-0.02em' }}>{displayPrice.toLocaleString()} DZD</span>
            {hasDiscount && <span className="text-base line-through" style={{ color: SUBTLE }}>{product.price.toLocaleString()}</span>}
          </div>
          {hasDiscount && (
            <span className="inline-block mt-2.5 font-bold text-[11px] px-3 py-1.5 rounded-full" style={{ color: accent, border: `1px solid ${accent}66` }}>
              {localText(language, { ar: `ربحت ${savings.toLocaleString()} دج`, en: `Save ${savings.toLocaleString()} · launch price`, fr: `Économisez ${savings.toLocaleString()} DZD` })}
            </span>
          )}
        </div>
      </section>

      {/* === MAIN CTA === */}
      <section className="px-5 sm:px-8 pt-6">
        <div className="max-w-2xl mx-auto">
          <button
            onClick={scrollToOrder}
            className="w-full rounded-2xl font-extrabold text-base sm:text-lg py-4 transition-transform duration-200 hover:scale-[1.01] active:scale-[0.98]"
            style={{ backgroundColor: accent, color: '#04222e', boxShadow: `0 12px 30px -6px ${accent}8c` }}
          >
            {buyNow}
          </button>
        </div>
      </section>

      {/* === DESCRIPTION === */}
      {content.productDescription && (
        <section className="px-5 sm:px-8 pt-8">
          <div className="max-w-2xl mx-auto">
            <p className="text-[15px] leading-relaxed whitespace-pre-line text-center" style={{ color: MUTED }}>{content.productDescription}</p>
          </div>
        </section>
      )}

      {/* === FEATURE ROWS (only extra bullets) === */}
      {rows.length > 0 && (
        <section className="px-5 sm:px-8 pt-8">
          <div className="max-w-2xl mx-auto flex flex-col gap-2.5">
            {rows.map((r, i) => (
              <div key={i} className="flex items-center gap-3 rounded-2xl p-3.5" style={{ backgroundColor: PANEL, border: `1px solid ${BORDER}` }}>
                <div className="w-9 h-9 flex-shrink-0 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${accent}14` }}>
                  <svg style={{ width: 18, height: 18 }} viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l4 4 10-11" /></svg>
                </div>
                <div>
                  <div className="font-bold text-[13.5px]" style={{ color: TEXT }}>{r.title}</div>
                  {r.description && <div className="text-[11.5px]" style={{ color: MUTED }}>{r.description}</div>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* === ORDER FORM (inverted dark) === */}
      <section className="px-5 sm:px-8 pt-10 pb-20">
        <div className="max-w-lg mx-auto">
          <h2 className="text-center font-extrabold text-lg mb-4" style={{ color: TEXT }}>
            {localText(language, { ar: 'اطلب الآن', en: 'Order now', fr: 'Commander' })}
          </h2>
          <LandingPageOrderForm
            product={product}
            storefront={storefront}
            pageId={page.pageId}
            design={{ primaryColor: accent, accentColor: accent, backgroundColor: BG, textColor: TEXT }}
            ctaText={buyNow}
          />
        </div>
      </section>

      {/* === FOOTER === */}
      <footer className="border-t py-6" style={{ borderColor: BORDER }}>
        <div className="max-w-2xl mx-auto px-5 text-center">
          <p className="text-xs" style={{ color: '#4a4f57' }}>
            &copy; {new Date().getFullYear()} {storefront.boutiqueName} — {localText(language, { ar: 'الجزائر', en: 'Algeria', fr: 'Algérie' })}
          </p>
        </div>
      </footer>

      <StickyOrderBar price={product.price} salePrice={product.salePrice} ctaText={buyNow} accentColor={accent} onOrderClick={scrollToOrder} />
    </div>
  )
}
