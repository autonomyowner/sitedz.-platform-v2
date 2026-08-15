'use client';

import { ReactNode, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Doc } from '@/convex/_generated/dataModel';
import { getR2PublicUrl } from '@/lib/r2';
import { useLanguage } from '@/lib/LanguageContext';
import { localText } from '@/lib/translations';
import { getPixelIds } from '@/lib/meta-pixel';
import dynamic from 'next/dynamic';
import TrackingScripts from './TrackingScripts';
import StorefrontHeader from './StorefrontHeader';
import CartDrawer from './CartDrawer';
import AnnouncementBar from './sections/AnnouncementBar';
import { getTemplateStyle } from '@/lib/templates';

// Lazy-load chatbot widget — saves ~50KB JS from critical path
const ChatbotWidget = dynamic(() => import('./ChatbotWidget'), {
  ssr: false,
  loading: () => null,
});

// Floating WhatsApp contact button (shown when seller set a WhatsApp number)
const WhatsAppButton = dynamic(() => import('./WhatsAppButton'), {
  ssr: false,
  loading: () => null,
});

interface StorefrontLayoutProps {
  storefront: Doc<'storefronts'>;
  children: ReactNode;
  /** When true (editor live preview), skip tracking pixels and the chatbot widget. */
  previewMode?: boolean;
}

// Generate Google Fonts URL from custom fonts.
// The css2 API returns a 400 (and breaks the entire combined request) if you
// ask for a weight a family doesn't publish. Map fonts whose available weights
// differ from the default 300–700 range; everything else uses the default.
const FONT_WEIGHTS: Record<string, string> = {
  Anton: '400', // single weight only
  'Bodoni Moda': '400;500;600;700;800;900', // no 300
  Archivo: '300;400;500;600;700;800;900',
};

function getGoogleFontsUrl(fonts: { display: string; body: string; arabic: string }): string {
  const uniqueFonts = [...new Set([fonts.display, fonts.body, fonts.arabic])];
  const families = uniqueFonts.map((font) => {
    const name = font.replace(/ /g, '+');
    const weights = FONT_WEIGHTS[font] ?? '300;400;500;600;700';
    return `family=${name}:wght@${weights}`;
  });
  return `https://fonts.googleapis.com/css2?${families.join('&')}&display=swap`;
}

// Helper to determine if a color is light
function isLightColor(color: string): boolean {
  const hex = color.replace('#', '');
  if (hex.length !== 6) return false;
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5;
}

export default function StorefrontLayout({ storefront, children, previewMode = false }: StorefrontLayoutProps) {
  const { language } = useLanguage();
  const isRTL = language === 'ar';

  const logoUrl = storefront.logoKey ? getR2PublicUrl(storefront.logoKey) : null;
  const pixelIds = useMemo(() => getPixelIds(storefront), [storefront.metaPixelId, storefront.metaPixelIds]);

  // Use extended colors if available, fallback to theme colors
  const colors = {
    primary: storefront.colors?.primary || storefront.theme.primaryColor || '#0a0a0a',
    accent: storefront.colors?.accent || storefront.theme.accentColor || '#c9a962',
    background: storefront.colors?.background || '#0a0a0a',
    text: storefront.colors?.text || '#f5f5dc',
    headerBg: storefront.colors?.headerBg || '#0a0a0a',
    footerBg: storefront.colors?.footerBg || '#0a0a0a',
    footerText: storefront.colors?.footerText, // optional explicit override
  };

  // Derived colors
  const isLightBg = isLightColor(colors.background);
  const textMuted = isLightBg ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.4)';
  const textSubtle = isLightBg ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.2)';
  const borderColor = isLightBg ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)';

  // The footer can have its own background (e.g. orange) independent of the page,
  // so derive its text colors from the footer background for correct contrast.
  // Threshold 0.6 keeps text white on saturated mid-tone backgrounds (e.g. orange).
  const footerHex = (colors.footerBg || '').replace('#', '');
  const footerLum =
    footerHex.length === 6
      ? (0.299 * parseInt(footerHex.slice(0, 2), 16) +
          0.587 * parseInt(footerHex.slice(2, 4), 16) +
          0.114 * parseInt(footerHex.slice(4, 6), 16)) /
        255
      : 0;
  // If the seller set an explicit footer text color, honor it; otherwise auto-pick
  // light text on dark/saturated backgrounds and dark text on light backgrounds.
  const footerTextOverride = colors.footerText;
  const footerTextIsLight = footerTextOverride
    ? isLightColor(footerTextOverride)
    : !(footerLum > 0.6);
  const footerFg = footerTextOverride || (footerTextIsLight ? '#ffffff' : '#1a1a1a');
  const footerMuted = footerTextIsLight ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.6)';
  const footerSubtle = footerTextIsLight ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.45)';
  const footerBorder = footerTextIsLight ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.1)';
  // On a colored footer the orange accent would clash/vanish, so use the foreground.
  const footerLink = footerTextOverride || (footerTextIsLight ? '#ffffff' : colors.accent);

  // Custom fonts from AI builder
  const fonts = storefront.fonts || {
    display: 'Playfair Display',
    body: 'Inter',
    arabic: 'Tajawal',
  };
  const googleFontsUrl = useMemo(() => getGoogleFontsUrl(fonts), [fonts]);

  // The announcement bar is rendered above the header (a true top banner) rather
  // than inline with the page sections. StorefrontPageClient filters it out of the
  // section list so it isn't rendered twice.
  const topAnnouncement = useMemo(
    () =>
      (storefront.sections as { type: string; enabled: boolean; content: { title?: string; titleAr?: string; backgroundColor?: string; textColor?: string } }[] | undefined)?.find(
        (s) => s.type === 'announcement' && s.enabled,
      ),
    [storefront.sections],
  );

  // Footer configuration
  const footer = storefront.footer || { showPoweredBy: true };
  const footerCustomText = language === 'ar' ? footer.customTextAr : footer.customText;

  return (
    <div
      className="min-h-screen"
      style={{
        '--color-primary': colors.primary,
        '--color-accent': colors.accent,
        '--color-background': colors.background,
        '--color-text': colors.text,
        '--color-text-muted': textMuted,
        '--color-text-subtle': textSubtle,
        '--color-border': borderColor,
        '--color-header-bg': colors.headerBg,
        '--color-footer-bg': colors.footerBg,
        '--font-display': `'${fonts.display}', serif`,
        '--font-body': `'${fonts.body}', sans-serif`,
        '--font-arabic': `'${fonts.arabic}', sans-serif`,
        backgroundColor: colors.background,
        color: colors.text,
        fontFamily: `'${fonts.body}', '${fonts.arabic}', sans-serif`,
      } as React.CSSProperties}
    >
      {/* Google Fonts */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link href={googleFontsUrl} rel="stylesheet" />
      <style>{`
        h1, h2, h3, h4, h5, h6 {
          font-family: '${fonts.display}', '${fonts.arabic}', serif !important;
          font-weight: 400;
          letter-spacing: 0.02em;
        }
        a {
          transition: color 0.3s ease;
        }
        button {
          font-family: inherit;
        }
      `}</style>

      {/* Seller tracking — Meta Pixel + GA4 (shared with landing pages) */}
      {!previewMode && (
        <TrackingScripts pixelIds={pixelIds} googleAnalyticsId={storefront.googleAnalyticsId} />
      )}

      {topAnnouncement?.content?.title && (
        <AnnouncementBar
          content={topAnnouncement.content}
          primaryColor={colors.primary}
          marquee={getTemplateStyle(storefront.templateId).marquee}
        />
      )}

      <StorefrontHeader
        slug={storefront.slug}
        sellerId={storefront.sellerId}
        boutiqueName={storefront.boutiqueName}
        logoUrl={logoUrl}
        socialLinks={storefront.socialLinks}
        colors={colors}
        fonts={fonts}
        position={topAnnouncement?.content?.title ? 'sticky' : 'fixed'}
      />

      <main>{children}</main>

      {/* Sophisticated Footer */}
      <footer
        className="border-t mt-0"
        style={{
          backgroundColor: colors.footerBg,
          borderColor: footerBorder,
        }}
      >
        {/* Main Footer */}
        <div className="max-w-[1600px] mx-auto px-6 lg:px-12 py-8 lg:py-24">
          {/* Mobile: compact single-column | Desktop: full grid */}
          <div className="hidden lg:grid lg:grid-cols-4 gap-8">
            {/* Brand Column */}
            <div className="lg:col-span-2">
              <Link href={`/${storefront.slug}`} className="inline-block">
                <div className="flex items-center gap-3">
                  {logoUrl ? (
                    <Image src={logoUrl} alt={storefront.boutiqueName} width={48} height={48} className="w-12 h-12 rounded-full object-cover" />
                  ) : (
                    <span
                      className="text-4xl font-light tracking-[0.3em]"
                      style={{ fontFamily: `'${fonts.display}', serif`, color: footerFg }}
                    >
                      {storefront.boutiqueName.charAt(0)}
                    </span>
                  )}
                  <span
                    className="text-xs tracking-[0.4em] uppercase"
                    style={{ color: footerMuted }}
                  >
                    {storefront.boutiqueName}
                  </span>
                </div>
              </Link>

              {(footerCustomText || storefront.description) && (
                <p
                  className="text-sm mt-6 max-w-sm leading-relaxed"
                  style={{ color: footerMuted }}
                >
                  {footerCustomText || storefront.description}
                </p>
              )}

              {/* Social Links */}
              {storefront.socialLinks && (
                <div className="flex items-center gap-4 mt-8">
                  {storefront.socialLinks.instagram && (
                    <a
                      href={storefront.socialLinks.instagram.startsWith('http') ? storefront.socialLinks.instagram : `https://instagram.com/${storefront.socialLinks.instagram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs tracking-[0.2em] uppercase transition-colors duration-300"
                      style={{ color: footerLink }}
                    >
                      Instagram
                    </a>
                  )}
                  {storefront.socialLinks.facebook && (
                    <a
                      href={storefront.socialLinks.facebook.startsWith('http') ? storefront.socialLinks.facebook : `https://facebook.com/${storefront.socialLinks.facebook}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs tracking-[0.2em] uppercase transition-colors duration-300"
                      style={{ color: footerLink }}
                    >
                      Facebook
                    </a>
                  )}
                  {storefront.socialLinks.tiktok && (
                    <a
                      href={storefront.socialLinks.tiktok.startsWith('http') ? storefront.socialLinks.tiktok : `https://tiktok.com/@${storefront.socialLinks.tiktok}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs tracking-[0.2em] uppercase transition-colors duration-300"
                      style={{ color: footerLink }}
                    >
                      TikTok
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Quick Links */}
            <div>
              <h4
                className="text-xs tracking-[0.3em] uppercase mb-6"
                style={{ color: footerMuted }}
              >
                {localText(language, { ar: 'روابط سريعة', en: 'Quick Links', fr: 'Liens rapides' })}
              </h4>
              <ul className="space-y-4">
                <li>
                  <Link
                    href={`/${storefront.slug}`}
                    className="text-sm transition-colors duration-300 hover:opacity-100"
                    style={{ color: footerMuted }}
                  >
                    {localText(language, { ar: 'الرئيسية', en: 'Home', fr: 'Accueil' })}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${storefront.slug}#products`}
                    className="text-sm transition-colors duration-300 hover:opacity-100"
                    style={{ color: footerMuted }}
                  >
                    {localText(language, { ar: 'المنتجات', en: 'Products', fr: 'Produits' })}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h4
                className="text-xs tracking-[0.3em] uppercase mb-6"
                style={{ color: footerMuted }}
              >
                {localText(language, { ar: 'تواصل', en: 'Contact', fr: 'Contact' })}
              </h4>
              <ul className="space-y-4">
                {storefront.socialLinks?.instagram && (
                  <li>
                    <a
                      href={storefront.socialLinks.instagram.startsWith('http') ? storefront.socialLinks.instagram : `https://instagram.com/${storefront.socialLinks.instagram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm transition-colors duration-300"
                      style={{ color: footerMuted }}
                    >
                      Instagram DM
                    </a>
                  </li>
                )}
                {storefront.socialLinks?.facebook && (
                  <li>
                    <a
                      href={storefront.socialLinks.facebook.startsWith('http') ? storefront.socialLinks.facebook : `https://facebook.com/${storefront.socialLinks.facebook}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm transition-colors duration-300"
                      style={{ color: footerMuted }}
                    >
                      Facebook
                    </a>
                  </li>
                )}
                {storefront.socialLinks?.tiktok && (
                  <li>
                    <a
                      href={storefront.socialLinks.tiktok.startsWith('http') ? storefront.socialLinks.tiktok : `https://tiktok.com/@${storefront.socialLinks.tiktok}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm transition-colors duration-300"
                      style={{ color: footerMuted }}
                    >
                      TikTok
                    </a>
                  </li>
                )}
                <li className="text-sm" style={{ color: footerMuted }}>
                  {localText(language, { ar: 'الجزائر', en: 'Algeria', fr: 'Algerie' })}
                </li>
              </ul>
            </div>
          </div>

          {/* Mobile: compact layout */}
          <div className="lg:hidden">
            {/* Brand + Name */}
            <div className="flex items-center gap-3">
              {logoUrl ? (
                <Image src={logoUrl} alt={storefront.boutiqueName} width={36} height={36} className="w-9 h-9 rounded-full object-cover" />
              ) : (
                <span
                  className="text-2xl font-light tracking-[0.3em]"
                  style={{ fontFamily: `'${fonts.display}', serif`, color: colors.text }}
                >
                  {storefront.boutiqueName.charAt(0)}
                </span>
              )}
              <span
                className="text-xs tracking-[0.3em] uppercase"
                style={{ color: footerMuted }}
              >
                {storefront.boutiqueName}
              </span>
            </div>

            {(footerCustomText || storefront.description) && (
              <p
                className="text-xs mt-3 max-w-sm leading-relaxed"
                style={{ color: footerMuted }}
              >
                {footerCustomText || storefront.description}
              </p>
            )}

            {/* Social links row */}
            {storefront.socialLinks && (
              <div className="flex items-center gap-4 mt-4">
                {storefront.socialLinks.instagram && (
                  <a
                    href={storefront.socialLinks.instagram.startsWith('http') ? storefront.socialLinks.instagram : `https://instagram.com/${storefront.socialLinks.instagram}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs tracking-[0.15em] uppercase transition-colors duration-300"
                    style={{ color: footerLink }}
                  >
                    Instagram
                  </a>
                )}
                {storefront.socialLinks.facebook && (
                  <a
                    href={storefront.socialLinks.facebook.startsWith('http') ? storefront.socialLinks.facebook : `https://facebook.com/${storefront.socialLinks.facebook}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs tracking-[0.15em] uppercase transition-colors duration-300"
                    style={{ color: footerLink }}
                  >
                    Facebook
                  </a>
                )}
                {storefront.socialLinks.tiktok && (
                  <a
                    href={storefront.socialLinks.tiktok.startsWith('http') ? storefront.socialLinks.tiktok : `https://tiktok.com/@${storefront.socialLinks.tiktok}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs tracking-[0.15em] uppercase transition-colors duration-300"
                    style={{ color: footerLink }}
                  >
                    TikTok
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t" style={{ borderColor: footerBorder }}>
          <div className="max-w-[1600px] mx-auto px-4 lg:px-12 py-4 lg:py-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4">
              <div className="flex items-center gap-2">
                <p
                  className="text-[10px] tracking-[0.2em] uppercase"
                  style={{ color: footerSubtle }}
                >
                  &copy; {new Date().getFullYear()} {storefront.boutiqueName}
                </p>
                {footer.showPoweredBy !== false && (
                  <>
                    <span className="text-[10px]" style={{ color: footerSubtle }}>|</span>
                    <a
                      href="https://sitedz.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] tracking-[0.1em] transition-colors duration-300"
                      style={{ color: footerMuted }}
                    >
                      Powered by SiteDZ
                    </a>
                  </>
                )}
              </div>

              <div className="flex items-center gap-3 lg:gap-6">
                <span
                  className="text-[10px] tracking-[0.15em] lg:tracking-[0.2em] uppercase"
                  style={{ color: footerSubtle }}
                >
                  {localText(language, { ar: 'التوصيل لجميع الولايات', en: 'Delivery to all wilayas', fr: 'Livraison dans toutes les wilayas' })}
                </span>
                <span
                  className="w-1 h-1 rounded-full"
                  style={{ backgroundColor: footerLink }}
                />
                <span
                  className="text-[10px] tracking-[0.15em] lg:tracking-[0.2em] uppercase"
                  style={{ color: footerSubtle }}
                >
                  {localText(language, { ar: 'الجزائر', en: 'Algeria', fr: 'Algerie' })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </footer>

      <CartDrawer slug={storefront.slug} colors={colors} fonts={fonts} />

      {/* Contact bubble: WhatsApp takes priority; AI chatbot is the opt-in fallback */}
      {!previewMode && (
        storefront.settings?.whatsappNumber ? (
          <WhatsAppButton
            number={storefront.settings.whatsappNumber}
            primaryColor={colors.primary}
          />
        ) : (
          <ChatbotWidget
            storefrontSlug={storefront.slug}
            primaryColor={colors.primary}
          />
        )
      )}
    </div>
  );
}
