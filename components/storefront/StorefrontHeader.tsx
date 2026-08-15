'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { useCart } from '@/lib/CartContext';
import { useLanguage } from '@/lib/LanguageContext';
import { localText, Language } from '@/lib/translations';

interface StorefrontHeaderProps {
  slug: string;
  sellerId: Id<'sellers'>;
  boutiqueName: string;
  logoUrl: string | null;
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    tiktok?: string;
    whatsapp?: string;
  };
  colors: {
    primary: string;
    accent: string;
    background: string;
    text: string;
    headerBg: string;
    footerBg: string;
  };
  fonts: {
    display: string;
    body: string;
    arabic: string;
  };
  // 'fixed' (default) overlays the page top; 'sticky' keeps the header in normal
  // flow so an element rendered above it (e.g. an announcement bar) stays visible.
  position?: 'fixed' | 'sticky';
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

export default function StorefrontHeader({
  slug,
  sellerId,
  boutiqueName,
  logoUrl,
  socialLinks,
  colors,
  fonts,
  position = 'fixed',
}: StorefrontHeaderProps) {
  const { totalItems, openCart } = useCart();
  const { language, setLanguage } = useLanguage();
  const isRTL = language === 'ar';
  const [isScrolled, setIsScrolled] = useState(false);
  const [showCatalogue, setShowCatalogue] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const catalogueRef = useRef<HTMLDivElement>(null);

  const isLightHeader = isLightColor(colors.headerBg);
  const textColor = isLightHeader ? colors.primary : colors.text;
  const textMuted = isLightHeader ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.7)';
  const borderColor = isLightHeader ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)';

  const allCategories = useQuery(api.categories.getCategoriesBySeller, { sellerId }) ?? [];
  const topLevel = allCategories
    .filter((c) => !c.parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const childrenByParent = new Map<string, typeof allCategories>();
  for (const c of allCategories) {
    if (c.parentId) {
      const list = childrenByParent.get(c.parentId) ?? [];
      list.push(c);
      childrenByParent.set(c.parentId, list);
    }
  }

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close catalogue on outside click
  useEffect(() => {
    if (!showCatalogue) return;
    const handler = (e: MouseEvent) => {
      if (catalogueRef.current && !catalogueRef.current.contains(e.target as Node)) {
        setShowCatalogue(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showCatalogue]);

  const catalogueLabel = localText(language, { ar: 'الكتالوغ', en: 'Catalogue', fr: 'Catalogue' });
  const hasCategories = topLevel.length > 0;

  return (
    <nav
      className={`${position} top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isScrolled ? 'backdrop-blur-md' : ''
      }`}
      style={{
        backgroundColor: isScrolled ? `${colors.headerBg}f5` : colors.headerBg,
        borderBottom: isScrolled ? `1px solid ${borderColor}` : 'none',
      }}
    >
      <div className="max-w-[1600px] mx-auto px-4 md:px-6 lg:px-12" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="flex items-center justify-between h-14 md:h-20 lg:h-24">
          {/* Left - Navigation */}
          <div className="flex items-center gap-4 md:gap-10 relative z-10">
            <Link
              href={`/${slug}`}
              className="transition-colors duration-300 hover:opacity-100 flex items-center gap-1.5"
              style={{ color: textMuted }}
              aria-label="Home"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="md:hidden"><path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z"/><path d="M9 21V12h6v9"/></svg>
              <span className="hidden md:inline text-xs tracking-[0.2em] uppercase">{localText(language, { ar: 'الرئيسية', en: 'Home', fr: 'Accueil' })}</span>
            </Link>
            <Link
              href={`/${slug}#products`}
              className="transition-colors duration-300 hover:opacity-100 flex items-center gap-1.5"
              style={{ color: textMuted }}
              aria-label="Products"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="md:hidden"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
              <span className="hidden md:inline text-xs tracking-[0.2em] uppercase">{localText(language, { ar: 'المنتجات', en: 'Products', fr: 'Produits' })}</span>
            </Link>

            {/* Catalogue dropdown — only when categories exist */}
            {hasCategories && (
              <div className="relative" ref={catalogueRef}>
                <button
                  onClick={() => setShowCatalogue((v) => !v)}
                  className="transition-colors duration-300 hover:opacity-100 flex items-center gap-1.5"
                  style={{ color: textMuted }}
                  aria-label={catalogueLabel}
                  aria-expanded={showCatalogue}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="md:hidden"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
                  <span className="hidden md:inline text-xs tracking-[0.2em] uppercase">{catalogueLabel}</span>
                  <svg className="hidden md:inline" width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 5l3 3 3-3"/></svg>
                </button>

                {showCatalogue && (
                  <>
                    {/* Desktop mega-menu */}
                    <div
                      className="hidden md:block absolute mt-3 p-6 rounded-2xl shadow-2xl"
                      style={{
                        backgroundColor: colors.headerBg,
                        border: `1px solid ${borderColor}`,
                        minWidth: '480px',
                        maxWidth: '720px',
                        ...(isRTL ? { right: 0 } : { left: 0 }),
                      }}
                    >
                      <div
                        className="grid gap-x-8 gap-y-4"
                        style={{
                          gridTemplateColumns: `repeat(${Math.min(topLevel.length, 3)}, minmax(0, 1fr))`,
                        }}
                      >
                        {topLevel.map((parent) => {
                          const childList = (childrenByParent.get(parent._id) ?? []).sort(
                            (a, b) => a.sortOrder - b.sortOrder,
                          );
                          const parentName = isRTL ? (parent.nameAr || parent.name) : parent.name;
                          return (
                            <div key={parent._id}>
                              <Link
                                href={`/${slug}/c/${parent.slug ?? parent._id}`}
                                className="block text-sm font-semibold mb-2 hover:opacity-80"
                                style={{ color: textColor }}
                                onClick={() => setShowCatalogue(false)}
                              >
                                {parentName}
                              </Link>
                              <ul className="space-y-1">
                                {childList.map((child) => {
                                  const childName = isRTL ? (child.nameAr || child.name) : child.name;
                                  return (
                                    <li key={child._id}>
                                      <Link
                                        href={`/${slug}/c/${child.slug ?? child._id}`}
                                        className="block text-sm hover:opacity-100"
                                        style={{ color: textMuted }}
                                        onClick={() => setShowCatalogue(false)}
                                      >
                                        {childName}
                                      </Link>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Mobile accordion */}
                    <div
                      className="md:hidden fixed left-0 right-0 mt-3 mx-4 p-4 rounded-2xl shadow-2xl max-h-[70vh] overflow-y-auto"
                      style={{
                        backgroundColor: colors.headerBg,
                        border: `1px solid ${borderColor}`,
                      }}
                    >
                      <ul className="space-y-1">
                        {topLevel.map((parent) => {
                          const childList = (childrenByParent.get(parent._id) ?? []).sort(
                            (a, b) => a.sortOrder - b.sortOrder,
                          );
                          const parentName = isRTL ? (parent.nameAr || parent.name) : parent.name;
                          const isOpen = mobileExpanded === parent._id;
                          return (
                            <li key={parent._id}>
                              <div className="flex items-center justify-between">
                                <Link
                                  href={`/${slug}/c/${parent.slug ?? parent._id}`}
                                  className="block py-2 text-sm font-medium flex-1"
                                  style={{ color: textColor }}
                                  onClick={() => setShowCatalogue(false)}
                                >
                                  {parentName}
                                </Link>
                                {childList.length > 0 && (
                                  <button
                                    onClick={() => setMobileExpanded(isOpen ? null : parent._id)}
                                    className="p-2"
                                    style={{ color: textMuted }}
                                    aria-label="Expand"
                                  >
                                    {isOpen ? '−' : '+'}
                                  </button>
                                )}
                              </div>
                              {isOpen && childList.length > 0 && (
                                <ul className="ps-4 space-y-1 pb-2">
                                  {childList.map((child) => {
                                    const childName = isRTL ? (child.nameAr || child.name) : child.name;
                                    return (
                                      <li key={child._id}>
                                        <Link
                                          href={`/${slug}/c/${child.slug ?? child._id}`}
                                          className="block py-1.5 text-sm"
                                          style={{ color: textMuted }}
                                          onClick={() => setShowCatalogue(false)}
                                        >
                                          {childName}
                                        </Link>
                                      </li>
                                    );
                                  })}
                                </ul>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Center - Store Name / Logo */}
          <Link
            href={`/${slug}`}
            className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2"
          >
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={boutiqueName}
                width={48}
                height={48}
                className="w-8 h-8 md:w-10 md:h-10 lg:w-12 lg:h-12 rounded-full object-cover"
              />
            ) : (
              <span
                className="text-base md:text-lg lg:text-xl font-medium tracking-[0.15em] truncate max-w-[120px] sm:max-w-[180px] md:max-w-none"
                style={{ fontFamily: `'${fonts.display}', serif`, color: textColor }}
              >
                {boutiqueName}
              </span>
            )}
          </Link>

          {/* Right - Actions */}
          <div className="flex items-center gap-3 md:gap-6 lg:gap-10 ms-auto relative z-10">
            {/* Language Toggle */}
            <button
              onClick={() => {
                const cycle: Record<Language, Language> = { ar: 'en', en: 'fr', fr: 'ar' };
                setLanguage(cycle[language]);
              }}
              className="text-[11px] md:text-xs tracking-[0.1em] md:tracking-[0.15em] uppercase transition-colors duration-300 hover:opacity-100 whitespace-nowrap flex-shrink-0"
              style={{ color: textMuted }}
            >
              {localText(language, { ar: 'EN', en: 'FR', fr: 'AR' })}
            </button>

            {/* Cart Button */}
            <button
              onClick={openCart}
              className="relative group flex-shrink-0"
              aria-label="Shopping cart"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="md:hidden" style={{ color: textMuted }}><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
              <span
                className="hidden md:inline text-xs tracking-[0.2em] uppercase transition-colors duration-300 group-hover:opacity-100"
                style={{ color: textMuted }}
              >
                {localText(language, { ar: 'السلة', en: 'Cart', fr: 'Panier' })}
              </span>
              {totalItems > 0 && (
                <span
                  className="absolute -top-2 -right-3 md:-right-4 w-4 h-4 md:w-5 md:h-5 text-[9px] md:text-[10px] font-medium flex items-center justify-center rounded-full"
                  style={{
                    backgroundColor: colors.accent,
                    color: isLightColor(colors.accent) ? '#000' : '#fff',
                  }}
                >
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
