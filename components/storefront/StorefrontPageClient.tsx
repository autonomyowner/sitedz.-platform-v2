'use client';

import { useState, useEffect } from 'react';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Id, Doc } from '@/convex/_generated/dataModel';
import { StorefrontGridProduct } from '@/lib/storefront-types';
import { useCart } from '@/lib/CartContext';
import StorefrontView from '@/components/storefront/StorefrontView';

// Match the shape returned by getStorefrontProductsSummary
interface ProductsData {
  products: StorefrontGridProduct[];
  categories: Doc<'categories'>[];
}

interface StorefrontPageClientProps {
  slug: string;
  initialStorefront: Doc<'storefronts'> | null;
  initialProductsData: ProductsData | null;
}

export default function StorefrontPageClient({
  slug,
  initialStorefront,
  initialProductsData,
}: StorefrontPageClientProps) {
  const { setStorefrontSlug } = useCart();

  const [selectedCategory, setSelectedCategory] = useState<Id<'categories'> | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Real-time queries — use server data as fallback until WebSocket connects
  const liveStorefront = useQuery(api.storefronts.getStorefrontBySlug, { slug });
  const liveProductsData = useQuery(api.publicOrders.getStorefrontProductsSummary, { slug });

  const storefront = liveStorefront ?? initialStorefront;
  const productsData = liveProductsData ?? initialProductsData;

  // Set storefront slug for cart
  useEffect(() => {
    if (slug) {
      setStorefrontSlug(slug);
    }
  }, [slug, setStorefrontSlug]);

  // Loading state - only show skeleton if we have NO data at all
  if (!storefront || !productsData) {
    // If server pre-fetched null, it means store doesn't exist
    if (initialStorefront === null || initialProductsData === null) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Store Not Found</h1>
            <p className="text-slate-500 mb-6">This store doesn&apos;t exist or is not published.</p>
            <a
              href="/"
              className="inline-block px-6 py-3 bg-[#0054A6] text-white rounded-xl font-medium hover:opacity-90"
            >
              Go to SiteDZ
            </a>
          </div>
        </div>
      );
    }

    // Still loading from Convex (no server data available)
    return (
      <div className="min-h-screen" style={{ backgroundColor: '#f4f4f5' }}>
        {/* Header skeleton */}
        <div className="h-20 flex items-center justify-between px-6">
          <div className="w-16 h-3 rounded bg-black/10 skeleton-shimmer" />
          <div className="w-10 h-10 rounded-full bg-black/10 skeleton-shimmer" />
          <div className="w-12 h-3 rounded bg-black/10 skeleton-shimmer" />
        </div>
        {/* Hero skeleton */}
        <div className="w-full h-[60vh] bg-black/5 skeleton-shimmer" />
        {/* Products grid skeleton */}
        <div className="max-w-[1600px] mx-auto px-6 py-16">
          <div className="w-32 h-3 rounded bg-black/10 skeleton-shimmer mx-auto mb-4" />
          <div className="w-48 h-6 rounded bg-black/10 skeleton-shimmer mx-auto mb-12" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i}>
                <div className="aspect-[3/4] rounded bg-black/5 skeleton-shimmer mb-4" />
                <div className="w-3/4 h-3 rounded bg-black/10 skeleton-shimmer mb-2" />
                <div className="w-1/2 h-3 rounded bg-black/10 skeleton-shimmer" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const { products, categories } = productsData;

  // Build set of category ids whose products belong to the current selection.
  // If a parent category is selected, include all of its child category ids too.
  const selectedCategoryIds: Set<string> | null = (() => {
    if (!selectedCategory) return null;
    const ids = new Set<string>([selectedCategory as unknown as string]);
    for (const c of categories) {
      if (c.parentId === selectedCategory) ids.add(c._id as unknown as string);
    }
    return ids;
  })();

  // Filter products by category and search
  const filteredProducts = products.filter((p) => {
    const matchesCategory =
      !selectedCategoryIds || (p.categoryId && selectedCategoryIds.has(p.categoryId));
    const matchesSearch = !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <StorefrontView
      storefront={storefront}
      products={filteredProducts}
      categories={categories}
      selectedCategory={selectedCategory}
      onSelectCategory={(id) => setSelectedCategory(id as Id<'categories'> | null)}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    />
  );
}
