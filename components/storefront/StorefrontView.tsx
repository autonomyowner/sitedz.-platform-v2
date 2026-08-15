'use client';

import { memo } from 'react';
import { Id, Doc } from '@/convex/_generated/dataModel';
import { StorefrontGridProduct } from '@/lib/storefront-types';
import { getTemplateStyle } from '@/lib/templates';
import StorefrontLayout from '@/components/storefront/StorefrontLayout';
import CategoryNav from '@/components/storefront/CategoryNav';
import ProductGrid from '@/components/storefront/ProductGrid';
import SectionRenderer, { StorefrontSection } from '@/components/storefront/sections/SectionRenderer';

// Memoized so the editor live preview only re-renders sections whose props changed.
// On the public page sections render once per data update, so this is a no-op there.
const MemoSectionRenderer = memo(SectionRenderer);

interface StorefrontViewProps {
  storefront: Doc<'storefronts'>;
  /** Products already filtered (category/search) by the caller. */
  products: StorefrontGridProduct[];
  categories: Doc<'categories'>[];
  selectedCategory: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  /** Forwarded to StorefrontLayout — skips tracking scripts + chatbot in the editor preview. */
  previewMode?: boolean;
}

/**
 * Shared storefront renderer used by both the public store page
 * (StorefrontPageClient) and the dashboard template editor's live preview.
 * Rendering here must stay behaviorally identical to the public page.
 */
export default function StorefrontView({
  storefront,
  products,
  categories,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  previewMode = false,
}: StorefrontViewProps) {
  // Get colors and fonts for sections
  const colors = {
    primary: storefront.colors?.primary || storefront.theme.primaryColor || '#0a0a0a',
    accent: storefront.colors?.accent || storefront.theme.accentColor || '#c9a962',
    background: storefront.colors?.background || '#0a0a0a',
    text: storefront.colors?.text || '#f5f5dc',
  };

  const fonts = storefront.fonts || {
    display: 'Playfair Display',
    body: 'Inter',
    arabic: 'Tajawal',
  };

  // Premium-template card shape (portrait/square/rounded) derived from templateId.
  const { cardStyle } = getTemplateStyle(storefront.templateId);

  const sections =
    storefront.sections && storefront.sections.length > 0
      ? (storefront.sections as StorefrontSection[])
      : null;

  // If storefront has custom sections, render them dynamically
  if (sections && sections.length > 0) {
    // The announcement bar is rendered above the header by StorefrontLayout,
    // so exclude it here to avoid rendering it twice.
    const sortedSections = [...sections]
      .filter((s) => s.type !== 'announcement')
      .sort((a, b) => a.order - b.order);

    return (
      <StorefrontLayout storefront={storefront} previewMode={previewMode}>
        {sortedSections.map((section) => (
          <MemoSectionRenderer
            key={section.id}
            section={section}
            products={products}
            categories={categories}
            primaryColor={colors.primary}
            accentColor={colors.accent}
            backgroundColor={colors.background}
            textColor={colors.text}
            fonts={fonts}
            selectedCategory={selectedCategory}
            onSelectCategory={onSelectCategory}
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            cardStyle={cardStyle}
            boutiqueName={storefront.boutiqueName}
          />
        ))}
      </StorefrontLayout>
    );
  }

  // Legacy layout (no custom sections configured)
  return (
    <StorefrontLayout storefront={storefront} previewMode={previewMode}>
      {/* Spacer for fixed header */}
      <div className="h-24 lg:h-28" />

      {/* Store Description */}
      {storefront.description && (
        <div
          className="text-center pt-4 pb-12 px-6"
          style={{ backgroundColor: colors.background }}
        >
          <p
            className="text-base max-w-2xl mx-auto leading-relaxed"
            style={{ color: colors.text, opacity: 0.7 }}
          >
            {storefront.description}
          </p>
        </div>
      )}

      {/* Category Navigation */}
      <div className="max-w-7xl mx-auto px-4">
        <CategoryNav
          categories={categories}
          selectedCategory={selectedCategory as Id<'categories'> | null}
          onSelectCategory={onSelectCategory as (categoryId: Id<'categories'> | null) => void}
          primaryColor={colors.primary}
          accentColor={colors.accent}
          backgroundColor={colors.background}
          textColor={colors.text}
        />
      </div>

      {/* Products Grid */}
      <ProductGrid
        products={products}
        accentColor={colors.accent}
        backgroundColor={colors.background}
        textColor={colors.text}
        title="Products"
        titleAr="المنتجات"
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
        cardStyle={cardStyle}
      />
    </StorefrontLayout>
  );
}
