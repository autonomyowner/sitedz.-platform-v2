import type { Metadata } from 'next';
import { freshQuery } from '@/lib/storefront-cache';
import CheckoutPageClient from '@/components/storefront/CheckoutPageClient';

// Checkout is a transactional funnel page — keep it out of the index so crawl
// budget goes to product/category pages instead.
export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let initialStorefront = null;

  try {
    const { api } = require('@/convex/_generated/api');
    // Fresh, not cached — so a seller's rebrand (logo/name/colors) reflects on
    // checkout immediately instead of showing stale branding for up to 5 minutes.
    initialStorefront = await freshQuery(
      api.storefronts.getStorefrontBySlug,
      { slug }
    );
  } catch (err) {
    console.error('[CheckoutPage] Server pre-fetch failed:', err);
  }

  return (
    <CheckoutPageClient
      slug={slug}
      initialStorefront={initialStorefront as never}
    />
  );
}
