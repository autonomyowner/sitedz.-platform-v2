'use client';

import { Doc, Id } from '@/convex/_generated/dataModel';
import { useLanguage } from '@/lib/LanguageContext';
import { localText } from '@/lib/translations';
import { isLightColor } from '@/lib/colors';

interface CategoryNavProps {
  categories: Doc<'categories'>[];
  selectedCategory: Id<'categories'> | null;
  onSelectCategory: (categoryId: Id<'categories'> | null) => void;
  primaryColor: string;
  accentColor?: string;
  backgroundColor?: string;
  textColor?: string;
}

export default function CategoryNav({
  categories,
  selectedCategory,
  onSelectCategory,
  primaryColor,
  accentColor,
  backgroundColor = '#0a0a0a',
  textColor = '#f5f5dc',
}: CategoryNavProps) {
  const { language } = useLanguage();
  const isRTL = language === 'ar';

  if (categories.length === 0) return null;

  const isLightBg = isLightColor(backgroundColor);
  const dividerColor = isLightBg ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)';
  const mutedText = isLightBg ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.55)';
  const underlineColor = accentColor || primaryColor;

  // Hierarchy bookkeeping
  const topLevel = categories.filter((c) => !c.parentId);
  const childrenByParent = new Map<string, Doc<'categories'>[]>();
  for (const c of categories) {
    if (c.parentId) {
      const list = childrenByParent.get(c.parentId) ?? [];
      list.push(c);
      childrenByParent.set(c.parentId, list);
    }
  }

  const selected = selectedCategory ? categories.find((c) => c._id === selectedCategory) : null;
  const activeParentId =
    selected?.parentId ?? (selected && !selected.parentId ? selected._id : null);
  const activeChildren = activeParentId
    ? (childrenByParent.get(activeParentId) ?? []).sort((a, b) => a.sortOrder - b.sortOrder)
    : [];

  const renderTopItem = (
    label: string,
    isActive: boolean,
    onClick: () => void,
    key: string,
  ) => (
    <button
      key={key}
      onClick={onClick}
      className="relative px-1 py-3 whitespace-nowrap transition-opacity duration-200 group"
      style={{
        color: isActive ? textColor : mutedText,
        opacity: isActive ? 1 : 0.85,
      }}
    >
      <span
        className="text-[11px] md:text-xs tracking-[0.18em] uppercase font-medium"
      >
        {label}
      </span>
      {/* Underline indicator */}
      <span
        className="absolute left-0 right-0 -bottom-px h-px transition-all duration-300"
        style={{
          backgroundColor: underlineColor,
          transform: isActive ? 'scaleX(1)' : 'scaleX(0)',
          transformOrigin: isRTL ? 'right' : 'left',
        }}
      />
      <span
        className="absolute left-0 right-0 -bottom-px h-px opacity-0 group-hover:opacity-40 transition-opacity duration-200"
        style={{ backgroundColor: textColor }}
      />
    </button>
  );

  const renderChildItem = (
    label: string,
    isActive: boolean,
    onClick: () => void,
    key: string,
  ) => (
    <button
      key={key}
      onClick={onClick}
      className="px-3 py-1 whitespace-nowrap transition-colors duration-200"
      style={{
        color: isActive ? textColor : mutedText,
        borderBottom: isActive ? `1px solid ${underlineColor}` : `1px solid transparent`,
        fontSize: '11px',
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="mb-10">
      {/* Top-level row — text nav with underline */}
      <div
        className="overflow-x-auto"
        style={{ borderBottom: `1px solid ${dividerColor}` }}
      >
        <div className="flex gap-6 md:gap-8 px-1">
          {renderTopItem(
            localText(language, { ar: 'الكل', en: 'All', fr: 'Tous' }),
            selectedCategory === null,
            () => onSelectCategory(null),
            'all',
          )}
          {topLevel
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((category) => {
              const isActive = activeParentId === category._id;
              const label = isRTL ? (category.nameAr || category.name) : category.name;
              return renderTopItem(
                label,
                isActive,
                () => onSelectCategory(category._id),
                category._id,
              );
            })}
        </div>
      </div>

      {/* Subcategory row — minimal text chips */}
      {activeChildren.length > 0 && (
        <div className="overflow-x-auto pt-3">
          <div className="flex gap-2 md:gap-3 px-1">
            {activeChildren.map((child) => {
              const isActive = selectedCategory === child._id;
              const label = isRTL ? (child.nameAr || child.name) : child.name;
              return renderChildItem(label, isActive, () => onSelectCategory(child._id), child._id);
            })}
          </div>
        </div>
      )}
    </div>
  );
}
