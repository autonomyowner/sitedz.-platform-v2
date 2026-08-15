'use client';

import { useMemo, useState } from 'react';
import { Id, Doc } from '@/convex/_generated/dataModel';
import { StorefrontGridProduct } from '@/lib/storefront-types';
import { CartProvider } from '@/lib/CartContext';
import StorefrontView from '@/components/storefront/StorefrontView';
import { StorefrontSection } from '@/components/storefront/sections';

export interface EditorColors {
  primary: string;
  accent: string;
  background: string;
  text: string;
  headerBg: string;
  footerBg: string;
  footerText?: string;
}

interface EditorPreviewProps {
  /** Saved storefront doc — supplies logo, slug, footer config, social links. */
  storefront: Doc<'storefronts'>;
  /** Live editor state — overrides the saved doc so changes show before saving. */
  sections: StorefrontSection[];
  colors: EditorColors;
  pendingFonts: { display: string; body: string; arabic: string } | null;
  /** Currently-selected template id — drives premium card shape / marquee in preview. */
  templateId: string;
  products: StorefrontGridProduct[];
  categories: Doc<'categories'>[];
}

/**
 * Live preview of the storefront driven by the editor's local state.
 * Renders the real storefront components — links are neutralized so clicking
 * a product or footer link doesn't navigate away from the editor, and the
 * cart doesn't persist to the seller's real localStorage cart.
 */
export default function EditorPreview({
  storefront,
  sections,
  colors,
  pendingFonts,
  templateId,
  products,
  categories,
}: EditorPreviewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Merge live editor state over the saved doc
  const previewStorefront = useMemo(
    () =>
      ({
        ...storefront,
        templateId,
        sections: sections as unknown as Doc<'storefronts'>['sections'],
        colors,
        fonts: pendingFonts ?? storefront.fonts,
      }) as Doc<'storefronts'>,
    [storefront, templateId, sections, colors, pendingFonts],
  );

  // Same category-expansion + search filtering as the public page
  const filteredProducts = useMemo(() => {
    const selectedCategoryIds: Set<string> | null = (() => {
      if (!selectedCategory) return null;
      const ids = new Set<string>([selectedCategory]);
      for (const c of categories) {
        if ((c.parentId as unknown as string) === selectedCategory) {
          ids.add(c._id as unknown as string);
        }
      }
      return ids;
    })();

    return products.filter((p) => {
      const matchesCategory =
        !selectedCategoryIds || (p.categoryId && selectedCategoryIds.has(p.categoryId));
      const matchesSearch =
        !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, categories, selectedCategory, searchQuery]);

  // Swallow link clicks before Next's <Link> handles them (it respects
  // defaultPrevented). Buttons keep working — cart drawer, FAQ accordions.
  const neutralizeNav = (e: React.MouseEvent) => {
    const anchor = (e.target as HTMLElement).closest('a');
    if (anchor) e.preventDefault();
  };

  return (
    <div data-editor-preview onClickCapture={neutralizeNav}>
      <CartProvider persist={false}>
        <StorefrontView
          storefront={previewStorefront}
          products={filteredProducts}
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={(id) => setSelectedCategory(id as Id<'categories'> | null)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          previewMode
        />
      </CartProvider>
    </div>
  );
}
