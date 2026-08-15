'use client';

import Link from 'next/link';
import { Doc } from '@/convex/_generated/dataModel';
import { useLanguage } from '@/lib/LanguageContext';
import { localText } from '@/lib/translations';
import { getR2PublicUrl } from '@/lib/r2';
import { useParams } from 'next/navigation';

interface CategoryShowcaseSectionProps {
  content: {
    title?: string;
    titleAr?: string;
    backgroundColor?: string;
    textColor?: string;
    productsPerRow?: number;
  };
  categories: Doc<'categories'>[];
  primaryColor: string;
  accentColor: string;
}

export default function CategoryShowcaseSection({
  content,
  categories,
  primaryColor,
  accentColor,
}: CategoryShowcaseSectionProps) {
  const { language } = useLanguage();
  const isRTL = language === 'ar';
  const params = useParams();
  const storeSlug = (params?.slug as string) || '';

  // Top-level categories only — that's what's worth showcasing as tiles
  const topLevel = categories.filter((c) => !c.parentId);
  if (topLevel.length === 0) return null;

  const sorted = [...topLevel].sort((a, b) => a.sortOrder - b.sortOrder);
  const title = isRTL ? (content.titleAr || content.title) : content.title;
  const cols = Math.min(Math.max(content.productsPerRow ?? 3, 2), 4);
  const mdGridCols = cols === 2 ? '2' : cols === 3 ? '3' : '4';

  return (
    <section
      className="py-12 px-4"
      style={{ backgroundColor: content.backgroundColor || 'transparent' }}
    >
      <div className="max-w-7xl mx-auto">
        {title && (
          <h2
            className="text-2xl md:text-3xl font-bold mb-8 text-center"
            style={{ color: content.textColor || '#1e293b' }}
          >
            {title}
          </h2>
        )}
        <div
          className={`grid grid-cols-2 gap-4 md:gap-6 ${
            mdGridCols === '2'
              ? 'md:grid-cols-2'
              : mdGridCols === '3'
              ? 'md:grid-cols-3'
              : 'md:grid-cols-4'
          }`}
        >
          {sorted.map((category) => {
            const imageUrl = category.imageKey ? getR2PublicUrl(category.imageKey) : null;
            const name = isRTL ? (category.nameAr || category.name) : category.name;
            const href = `/${storeSlug}/c/${category.slug ?? category._id}`;

            return (
              <Link
                key={category._id}
                href={href}
                className="relative group block overflow-hidden rounded-2xl aspect-[4/5] md:aspect-[3/4]"
                style={{ backgroundColor: primaryColor }}
              >
                {imageUrl ? (
                  <div
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                    style={{ backgroundImage: `url(${imageUrl})` }}
                  />
                ) : null}
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(to top, ${primaryColor}ee, ${primaryColor}33 60%, transparent)`,
                  }}
                />
                <div className="relative h-full p-5 md:p-6 flex flex-col justify-end">
                  <h3
                    className="text-lg md:text-2xl font-medium text-white mb-2 leading-tight tracking-wide"
                    style={{ fontFamily: 'var(--font-outfit), serif' }}
                  >
                    {name}
                  </h3>
                  <span
                    className="inline-flex items-center gap-2 text-[10px] md:text-[11px] tracking-[0.2em] uppercase font-medium pb-1 w-fit"
                    style={{
                      color: '#ffffff',
                      borderBottom: `1px solid ${accentColor}`,
                    }}
                  >
                    {localText(language, { ar: 'تسوق', en: 'Shop', fr: 'Voir' })}
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
