'use client';

import { getR2PublicUrl } from '@/lib/r2';
import { useLanguage } from '@/lib/LanguageContext';
import { localText } from '@/lib/translations';

interface TypographicHeroProps {
  content: {
    subtitle?: string;
    subtitleAr?: string;
    imageKey?: string;
    backgroundColor?: string;
    textColor?: string;
    ctaText?: string;
    ctaTextAr?: string;
    ctaLink?: string;
  };
  boutiqueName: string;
  fonts?: {
    display: string;
    body: string;
    arabic: string;
  };
}

// GAZU-style hero: the boutique name as massive display type with the seller's
// hero image layered over the letters. Used when a hero section sets
// content.layout === 'typographic' (currently only the Gaza template).
export default function TypographicHero({ content, boutiqueName, fonts }: TypographicHeroProps) {
  const { language } = useLanguage();
  const isRTL = language === 'ar';

  const subtitle = isRTL ? (content.subtitleAr || content.subtitle) : content.subtitle;
  const ctaText = isRTL ? (content.ctaTextAr || content.ctaText) : content.ctaText;
  const imageUrl = content.imageKey ? getR2PublicUrl(content.imageKey) : null;

  const bg = content.backgroundColor || '#e8e6e1';
  const ink = content.textColor || '#111111';
  // Latin display fonts (Archivo) have no Arabic glyphs — fall back to the
  // template's Arabic font so Arabic boutique names keep the intended look.
  const hasArabicName = /[؀-ۿ]/.test(boutiqueName);
  const displayFont = fonts ? `'${fonts.display}', '${fonts.arabic}', sans-serif` : 'inherit';
  const bodyFont = fonts ? `'${fonts.body}', '${fonts.arabic}', sans-serif` : 'inherit';

  // Scale the giant name to span near edge-to-edge regardless of length,
  // with a floor so long names stay legible on phones.
  const nameLength = Math.max(boutiqueName.length, 3);
  const nameFontSize = `clamp(2rem, ${(130 / nameLength).toFixed(2)}vw, 20vw)`;

  return (
    <section
      dir={isRTL ? 'rtl' : 'ltr'}
      className="relative overflow-hidden flex flex-col justify-between min-h-[88vh] pt-28 pb-8"
      style={{ backgroundColor: bg }}
    >
      {/* Tagline (top-start) */}
      {subtitle && (
        <p
          className="relative z-20 px-6 md:px-12 text-[11px] md:text-xs tracking-[0.35em] uppercase max-w-[260px] leading-relaxed"
          style={{ color: ink, fontFamily: bodyFont }}
        >
          {subtitle}
        </p>
      )}

      {/* Giant boutique name with the hero image layered over it */}
      <div className="relative flex-1 flex items-center justify-center min-h-[46vh] my-4">
        <h1
          className="absolute inset-0 flex items-center justify-center select-none uppercase font-black leading-none text-center break-words"
          style={{
            fontFamily: displayFont,
            color: ink,
            fontSize: nameFontSize,
            // Negative tracking tightens Latin display type but can break
            // Arabic glyph joining — only apply it to non-Arabic names.
            letterSpacing: hasArabicName ? undefined : '-0.02em',
          }}
        >
          {boutiqueName}
        </h1>
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt=""
            className="relative z-10 max-h-[52vh] md:max-h-[60vh] w-auto max-w-[85vw] object-contain"
          />
        )}
      </div>

      {/* Bottom row: CTA (start) + collection label (end) */}
      <div className="relative z-20 flex items-end justify-between gap-4 px-6 md:px-12">
        <div className="flex items-center gap-6">
          {ctaText && (
            <a
              href={content.ctaLink || '#products'}
              className="px-8 py-3.5 text-[11px] tracking-[0.25em] uppercase font-semibold transition-opacity hover:opacity-80"
              style={{ backgroundColor: ink, color: '#ffffff' }}
            >
              {ctaText}
            </a>
          )}
          <a
            href="#products"
            className="hidden sm:inline-block text-[11px] tracking-[0.25em] uppercase underline underline-offset-8"
            style={{ color: ink }}
          >
            {localText(language, { ar: 'اكتشف الجديد', en: 'Explore new in', fr: 'Découvrir' })}
          </a>
        </div>
        <p
          className="text-[10px] md:text-[11px] tracking-[0.3em] uppercase text-end leading-loose"
          style={{ color: ink }}
        >
          {localText(language, { ar: 'كولكسيون جديدة', en: 'New collection', fr: 'Nouvelle collection' })}
          <br />
          {new Date().getFullYear()}
        </p>
      </div>
    </section>
  );
}
