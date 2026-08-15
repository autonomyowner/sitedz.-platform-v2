'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Doc } from '@/convex/_generated/dataModel';
import { useCart } from '@/lib/CartContext';
import { useLanguage } from '@/lib/LanguageContext';
import { localText } from '@/lib/translations';
import { getR2PublicUrl } from '@/lib/r2';
import StorefrontLayout from './StorefrontLayout';
import ProductGrid from './ProductGrid';

interface CategoryPageData {
  storefront: Doc<'storefronts'>;
  category: Doc<'categories'>;
  parent: Doc<'categories'> | null;
  children: Doc<'categories'>[];
  siblings: Doc<'categories'>[];
  products: Doc<'products'>[];
  redirectFromSlug?: string;
}

interface CategoryPageClientProps {
  slug: string;
  categorySlug: string;
  initialData: CategoryPageData | null;
}

export default function CategoryPageClient({
  slug,
  categorySlug,
  initialData,
}: CategoryPageClientProps) {
  const { language } = useLanguage();
  const isRTL = language === 'ar';
  const { setStorefrontSlug } = useCart();

  const live = useQuery(api.publicOrders.getStorefrontCategory, {
    storeSlug: slug,
    categorySlug,
  });

  const data = (live ?? initialData) as CategoryPageData | null;

  useEffect(() => {
    if (slug) setStorefrontSlug(slug);
  }, [slug, setStorefrontSlug]);

  if (!data) {
    if (initialData === null) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-slate-900 mb-2">
              {localText(language, { ar: 'الفئة غير موجودة', en: 'Category Not Found', fr: 'Catégorie introuvable' })}
            </h1>
            <Link
              href={`/${slug}`}
              className="inline-block mt-4 px-6 py-3 bg-[#0054A6] text-white rounded-xl font-medium hover:opacity-90"
            >
              {localText(language, { ar: 'العودة للمتجر', en: 'Back to store', fr: 'Retour à la boutique' })}
            </Link>
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-screen" style={{ backgroundColor: '#0a0a0a' }}>
        <div className="h-20" />
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="h-64 rounded-2xl bg-white/5 skeleton-shimmer mb-8" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="aspect-[3/4] rounded bg-white/5 skeleton-shimmer" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const { storefront, category, parent, children, products } = data;

  const colors = {
    primary: storefront.colors?.primary || storefront.theme.primaryColor || '#0a0a0a',
    accent: storefront.colors?.accent || storefront.theme.accentColor || '#c9a962',
    background: storefront.colors?.background || '#0a0a0a',
    text: storefront.colors?.text || '#f5f5dc',
  };

  const displayName = isRTL ? (category.nameAr || category.name) : category.name;
  const displayDescription = isRTL
    ? (category.descriptionAr || category.descriptionEn || '')
    : (category.descriptionEn || category.descriptionAr || '');

  const heroImage = category.imageKey ? getR2PublicUrl(category.imageKey) : null;

  return (
    <StorefrontLayout storefront={storefront}>
      <div className="h-24 lg:h-28" />

      {/* Hero */}
      <section
        className="relative w-full"
        style={{ backgroundColor: colors.background }}
      >
        {heroImage ? (
          <div
            className="relative w-full h-[40vh] lg:h-[50vh] overflow-hidden"
            style={{
              backgroundImage: `url(${heroImage})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div className="absolute inset-0 bg-black/40" />
            <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-6">
              <h1
                className="text-4xl lg:text-6xl font-bold mb-3 text-white"
                style={{ fontFamily: 'var(--font-outfit), serif' }}
              >
                {displayName}
              </h1>
              {displayDescription && (
                <p className="max-w-2xl text-white/90 text-lg leading-relaxed">
                  {displayDescription}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <h1
              className="text-4xl lg:text-5xl font-bold mb-3"
              style={{ color: colors.text, fontFamily: 'var(--font-outfit), serif' }}
            >
              {displayName}
            </h1>
            {displayDescription && (
              <p
                className="max-w-2xl mx-auto text-lg leading-relaxed"
                style={{ color: colors.text, opacity: 0.7 }}
              >
                {displayDescription}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Breadcrumbs */}
      <nav
        className="max-w-7xl mx-auto px-4 pt-6 text-sm"
        style={{ color: colors.text, opacity: 0.7 }}
        aria-label="Breadcrumb"
      >
        <ol className="flex items-center gap-2 flex-wrap">
          <li>
            <Link href={`/${slug}`} className="hover:underline">
              {localText(language, { ar: 'الرئيسية', en: 'Home', fr: 'Accueil' })}
            </Link>
          </li>
          {parent && (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href={`/${slug}/c/${parent.slug ?? parent._id}`}
                  className="hover:underline"
                >
                  {isRTL ? (parent.nameAr || parent.name) : parent.name}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden="true">/</li>
          <li className="font-medium" style={{ color: colors.text }}>
            {displayName}
          </li>
        </ol>
      </nav>

      {/* Child chips (only for parent categories) */}
      {children.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 pt-6 overflow-x-auto">
          <div className="flex gap-6 md:gap-8" style={{ borderBottom: `1px solid rgba(255,255,255,0.08)` }}>
            {children.map((child) => (
              <Link
                key={child._id}
                href={`/${slug}/c/${child.slug ?? child._id}`}
                className="px-1 py-3 whitespace-nowrap text-[11px] md:text-xs tracking-[0.18em] uppercase font-medium transition-opacity duration-200 hover:opacity-100"
                style={{ color: colors.text, opacity: 0.7 }}
              >
                {isRTL ? (child.nameAr || child.name) : child.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Product grid */}
      <div className="max-w-7xl mx-auto pt-8">
        <ProductGrid
          products={products}
          accentColor={colors.accent}
          backgroundColor={colors.background}
          textColor={colors.text}
          title={displayName}
          titleAr={category.nameAr}
        />
      </div>
    </StorefrontLayout>
  );
}
