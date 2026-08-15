import { cachedQuery, freshQuery, pruneCache } from '@/lib/storefront-cache';
import StorefrontPageClient from '@/components/storefront/StorefrontPageClient';
// Lazy ConvexHttpClient for server-side fetching (Workers-compatible)
let _convex: import('convex/browser').ConvexHttpClient;
function getConvex() {
  if (!_convex) {
    const { ConvexHttpClient } = require('convex/browser');
    _convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  }
  return _convex;
}

export default async function StorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let initialStorefront = null;
  let initialProductsData = null;

  try {
    const { api } = require('@/convex/_generated/api');

    // Fetch storefront + products in parallel.
    // Storefront config is fetched FRESH (not cached) so a seller's just-saved
    // template/theme renders immediately on reload instead of flashing the old design.
    // Products keep the stale-while-revalidate cache — they change less and the live
    // query reconciles them after hydration.
    const [storefront, productsData] = await Promise.all([
      freshQuery(api.storefronts.getStorefrontBySlug, { slug }),
      cachedQuery(api.publicOrders.getStorefrontProductsSummary, { slug }, `sp:${slug}`),
    ]);

    initialStorefront = storefront;
    initialProductsData = productsData;

    // Prune cache periodically
    pruneCache();
  } catch (err) {
    console.error('[StorefrontPage] Server pre-fetch failed:', err);
    // Client will fetch via useQuery as fallback
  }

  return (
    <StorefrontPageClient
      slug={slug}
      initialStorefront={initialStorefront as never}
      initialProductsData={initialProductsData as never}
    />
  );
}
