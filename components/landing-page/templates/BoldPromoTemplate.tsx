'use client'

import { useEffect, useState } from 'react'
import { localText } from '@/lib/translations'
import { getR2PublicUrl } from '@/lib/r2'
import LandingPageOrderForm from '../LandingPageOrderForm'
import StickyOrderBar from '../StickyOrderBar'
import { TemplateProps } from './types'

// ============================================================
// BOLD PROMO TEMPLATE  (templateType: 'promo')
// High-energy discount page for ad traffic: countdown bar, big
// discount stamp, savings callout, stock-urgency bar, benefit
// chips, loud CTA. Two-colour scheme — accent drives the hero,
// the store primary drives the countdown + main CTA.
// ============================================================

const TEXT = '#1a1a1a'
const MUTED = '#6b7280'

// Self-contained countdown to the next local midnight. Renders nothing until
// mounted on the client so SSR/CSR markup matches (no hydration mismatch).
function Countdown({ primary, label }: { primary: string; label: string }) {
  const [parts, setParts] = useState<[string, string, string] | null>(null)

  useEffect(() => {
    const tick = () => {
      const now = new Date()
      const end = new Date(now)
      end.setHours(24, 0, 0, 0)
      const diff = Math.max(0, end.getTime() - now.getTime())
      const h = Math.floor(diff / 3_600_000)
      const m = Math.floor((diff % 3_600_000) / 60_000)
      const s = Math.floor((diff % 60_000) / 1000)
      const pad = (n: number) => n.toString().padStart(2, '0')
      setParts([pad(h), pad(m), pad(s)])
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="py-2.5 px-4 flex items-center justify-center gap-2.5" style={{ backgroundColor: primary }}>
      <span className="text-white font-bold text-[11px] sm:text-xs tracking-wide">⏰ {label}</span>
      <div className="flex items-center gap-1" style={{ minWidth: 96, justifyContent: 'center' }}>
        {parts ? (
          <>
            <Cell v={parts[0]} primary={primary} />
            <span className="text-white font-extrabold text-sm">:</span>
            <Cell v={parts[1]} primary={primary} />
            <span className="text-white font-extrabold text-sm">:</span>
            <Cell v={parts[2]} primary={primary} />
          </>
        ) : (
          <span className="text-white/70 font-extrabold text-sm">--:--:--</span>
        )}
      </div>
    </div>
  )
}

function Cell({ v, primary }: { v: string; primary: string }) {
  return (
    <span className="rounded-md font-extrabold text-[13px] px-1.5 py-0.5 bg-white" style={{ color: primary }}>{v}</span>
  )
}

export default function BoldPromoTemplate({ page, product, storefront, language, isRTL }: TemplateProps) {
  const { content } = page

  const accent = storefront.colors?.accent || page.design.accentColor || '#F7941D'
  const primary = storefront.colors?.primary || page.design.primaryColor || '#0054A6'

  const hasDiscount = product.salePrice !== undefined && product.salePrice < product.price
  const discountPercent = hasDiscount ? Math.round(((product.price - product.salePrice!) / product.price) * 100) : 0
  const savings = hasDiscount ? product.price - product.salePrice! : 0
  const displayPrice = hasDiscount ? product.salePrice! : product.price

  const heroImg = product.imageKeys[0] ? getR2PublicUrl(product.imageKeys[0]) : null
  const chips = content.featureBullets.map((b) => b.title).filter(Boolean)

  // Only show stock urgency when the count is genuinely low (don't fake scarcity).
  const showStock = product.stock > 0 && product.stock <= 50
  const stockFill = showStock ? Math.min(92, Math.max(28, 100 - product.stock)) : 0

  const scrollToOrder = () => document.getElementById('order-form')?.scrollIntoView({ behavior: 'smooth' })

  const buyNow = content.ctaText || localText(language, { ar: 'اطلب الآن', en: 'Grab the deal', fr: 'Profiter de l’offre' })
  const megaSale = hasDiscount
    ? localText(language, { ar: `تخفيض ${discountPercent}%`, en: `Mega sale — ${discountPercent}% off`, fr: `Méga promo — ${discountPercent}%` })
    : localText(language, { ar: 'عرض خاص', en: 'Special offer', fr: 'Offre spéciale' })

  return (
    <div className="min-h-screen" dir={isRTL ? 'rtl' : 'ltr'} style={{ backgroundColor: '#ffffff', color: TEXT }}>
      {/* === COUNTDOWN === */}
      <Countdown primary={primary} label={localText(language, { ar: 'العرض يكمل في', en: 'Offer ends in', fr: 'Fin de l’offre dans' })} />

      {/* === HERO === */}
      <section
        className="relative overflow-hidden px-5 pt-6 pb-7 sm:px-8"
        style={{ background: `linear-gradient(150deg, ${accent}, ${accent}cc)` }}
      >
        <div className="absolute -top-8 rounded-full" style={{ [isRTL ? 'left' : 'right']: '-2rem', width: 140, height: 140, background: 'rgba(255,255,255,0.12)' }} />
        <div className="max-w-2xl mx-auto relative">
          <span className="inline-block bg-white font-extrabold text-[11px] tracking-wide px-3 py-1.5 rounded-md" style={{ color: accent, transform: 'rotate(-2deg)' }}>
            🔥 {megaSale}
          </span>
          <h1 className="font-extrabold text-white mt-3.5 leading-[1.05]" style={{ fontSize: 'clamp(1.8rem, 7vw, 2.4rem)', letterSpacing: '-0.02em', textShadow: '0 2px 8px rgba(0,0,0,0.12)' }}>
            {content.headline || product.name}
          </h1>
          {content.subheadline && <p className="font-semibold text-white/95 mt-2 text-sm sm:text-base">{content.subheadline}</p>}

          {heroImg && (
            <div className="mt-4 relative bg-white rounded-3xl overflow-hidden" style={{ boxShadow: '0 18px 40px -14px rgba(0,0,0,0.3)' }}>
              <img src={heroImg} alt={product.name} className="w-full h-auto object-cover" />
              {hasDiscount && (
                <div
                  className="absolute flex flex-col items-center justify-center rounded-full"
                  style={{ top: '-0.6rem', [isRTL ? 'left' : 'right']: '-0.4rem', width: 64, height: 64, backgroundColor: primary, boxShadow: `0 8px 18px ${primary}73`, transform: 'rotate(8deg)' }}
                >
                  <span className="text-white font-extrabold text-base leading-none">{discountPercent}%</span>
                  <span className="text-white/80 font-bold text-[8px]">OFF</span>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* === PRICE BLOCK === */}
      <section className="px-5 sm:px-8 pt-6 text-center">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-baseline justify-center gap-3 flex-wrap">
            <span className="font-extrabold leading-none" style={{ fontSize: 'clamp(2.2rem, 9vw, 2.75rem)', color: accent, letterSpacing: '-0.02em' }}>{displayPrice.toLocaleString()}</span>
            {hasDiscount && <span className="font-bold text-lg line-through" style={{ color: '#9ca3af' }}>{product.price.toLocaleString()}</span>}
          </div>
          <div className="font-semibold text-[13px] mt-1" style={{ color: TEXT }}>
            DZD · {localText(language, { ar: 'توصيل لكل 58 ولاية', en: 'delivery to all 58 wilayas', fr: 'livraison dans les 58 wilayas' })}
          </div>
          {hasDiscount && (
            <div className="inline-flex items-center gap-1.5 mt-3 rounded-full font-bold text-[13px] px-4 py-2" style={{ backgroundColor: '#eafaf0', color: '#157a36' }}>
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="#22B14C" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l4 4 10-11" /></svg>
              {localText(language, { ar: `ربحت ${savings.toLocaleString()} دج اليوم`, en: `You save ${savings.toLocaleString()} DZD today`, fr: `Économisez ${savings.toLocaleString()} DZD` })}
            </div>
          )}
        </div>
      </section>

      {/* === STOCK BAR (only when genuinely low) === */}
      {showStock && (
        <section className="px-5 sm:px-8 pt-6">
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-semibold text-[12.5px]" style={{ color: '#374151' }}>{localText(language, { ar: 'راهي تكمل!', en: 'Almost gone!', fr: 'Bientôt épuisé !' })}</span>
              <span className="font-bold text-[12.5px]" style={{ color: accent }}>{localText(language, { ar: `يبقى ${product.stock} برك`, en: `Only ${product.stock} left`, fr: `Plus que ${product.stock}` })}</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: `${accent}1f` }}>
              <div className="h-full rounded-full" style={{ width: `${stockFill}%`, background: `linear-gradient(90deg, ${accent}, ${accent}cc)` }} />
            </div>
          </div>
        </section>
      )}

      {/* === BENEFIT CHIPS (only when present) === */}
      {chips.length > 0 && (
        <section className="px-5 sm:px-8 pt-6">
          <div className="max-w-2xl mx-auto flex flex-wrap gap-2 justify-center">
            {chips.map((c, i) => (
              <span key={i} className="font-semibold text-[12px] px-3.5 py-2 rounded-full" style={{ color: accent, backgroundColor: `${accent}14` }}>{c}</span>
            ))}
          </div>
        </section>
      )}

      {/* === DESCRIPTION === */}
      {content.productDescription && (
        <section className="px-5 sm:px-8 pt-7">
          <div className="max-w-2xl mx-auto">
            <p className="text-base leading-relaxed whitespace-pre-line text-center" style={{ color: MUTED }}>{content.productDescription}</p>
          </div>
        </section>
      )}

      {/* === MAIN CTA === */}
      <section className="px-5 sm:px-8 pt-6">
        <div className="max-w-2xl mx-auto">
          <button
            onClick={scrollToOrder}
            className="w-full rounded-2xl text-white font-extrabold text-base sm:text-lg py-4 tracking-wide transition-transform duration-200 hover:scale-[1.01] active:scale-[0.98]"
            style={{ backgroundColor: primary, boxShadow: `0 12px 26px ${primary}66` }}
          >
            {buyNow} →
          </button>
        </div>
      </section>

      {/* === ORDER FORM === */}
      <section className="px-5 sm:px-8 pt-9 pb-20">
        <div className="max-w-lg mx-auto rounded-2xl p-4 sm:p-5" style={{ border: `2px solid ${accent}`, backgroundColor: `${accent}08` }}>
          <LandingPageOrderForm
            product={product}
            storefront={storefront}
            pageId={page.pageId}
            design={{ primaryColor: primary, accentColor: accent, backgroundColor: '#ffffff', textColor: TEXT }}
            ctaText={buyNow}
          />
        </div>
      </section>

      {/* === FOOTER === */}
      <footer className="border-t py-6" style={{ borderColor: 'rgba(0,0,0,0.08)' }}>
        <div className="max-w-2xl mx-auto px-5 text-center">
          <p className="text-xs" style={{ color: '#9ca3af' }}>
            &copy; {new Date().getFullYear()} {storefront.boutiqueName} — {localText(language, { ar: 'الجزائر', en: 'Algeria', fr: 'Algérie' })}
          </p>
        </div>
      </footer>

      <StickyOrderBar price={product.price} salePrice={product.salePrice} ctaText={buyNow} accentColor={accent} onOrderClick={scrollToOrder} />
    </div>
  )
}
