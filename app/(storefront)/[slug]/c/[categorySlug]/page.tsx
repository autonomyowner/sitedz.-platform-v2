import { permanentRedirect } from 'next/navigation';
import type { Metadata } from 'next';
import { cachedQuery, pruneCache } from '@/lib/storefront-cache';
import { getR2PublicUrl } from '@/lib/r2';
import CategoryPageClient from '@/components/storefront/CategoryPageClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; categorySlug: string }>;
}): Promise<Metadata> {
  const { slug, categorySlug } = await params;

  try {
    const { api } = require('@/convex/_generated/api');
    const data = await cachedQuery<{
      storefront: { boutiqueName: string };
      category: { name: string; nameAr: string; descriptionEn?: string; descriptionAr?: string; imageKey?: string };
    } | null>(
      api.publicOrders.getStorefrontCategory,
      { storeSlug: slug, categorySlug },
      `cat:${slug}:${categorySlug}`,
    );

    if (!data) return {};

    const title = `${data.category.name} — ${data.storefront.boutiqueName}`;
    const description = data.category.descriptionEn || data.category.descriptionAr || '';
    const ogImage = data.category.imageKey ? getR2PublicUrl(data.category.imageKey) : undefined;

    return {
      title,
      description,
      alternates: {
        canonical: `https://www.sitedz.com/${slug}/c/${categorySlug}`,
      },
      openGraph: {
        title,
        description,
        url: `https://www.sitedz.com/${slug}/c/${categorySlug}`,
        images: ogImage ? [{ url: ogImage }] : undefined,
      },
    };
  } catch {
    return {};
  }
}

export default async function StorefrontCategoryPage({
  params,
}: {
  params: Promise<{ slug: string; categorySlug: string }>;
}) {
  const { slug, categorySlug } = await params;

  let initialData: unknown = null;

  try {
    const { api } = require('@/convex/_generated/api');
    initialData = await cachedQuery(
      api.publicOrders.getStorefrontCategory,
      { storeSlug: slug, categorySlug },
      `cat:${slug}:${categorySlug}`,
    );
    pruneCache();
  } catch (err) {
    console.error('[CategoryPage] Server pre-fetch failed:', err);
  }

  // 301 redirect from old slug to canonical
  if (initialData && typeof initialData === 'object' && initialData !== null) {
    const data = initialData as { redirectFromSlug?: string; category?: { slug?: string } };
    if (data.redirectFromSlug && data.category?.slug && data.category.slug !== categorySlug) {
      permanentRedirect(`/${slug}/c/${data.category.slug}`);
    }
  }

  return (
    <CategoryPageClient
      slug={slug}
      categorySlug={categorySlug}
      initialData={initialData as never}
    />
  );
}
