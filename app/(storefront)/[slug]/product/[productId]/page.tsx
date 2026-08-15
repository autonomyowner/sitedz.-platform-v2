import { cachedQuery, pruneCache } from '@/lib/storefront-cache';
import ProductDetailClient from '@/components/storefront/ProductDetailClient';
import { Doc } from '@/convex/_generated/dataModel';

const R2_PUBLIC_URL =
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
  'https://cdn.sitedz.com';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string; productId: string }>;
}) {
  const { slug, productId } = await params;

  let initialData = null;

  try {
    const { api } = require('@/convex/_generated/api');

    initialData = await cachedQuery(
      api.publicOrders.getPublicProduct,
      { slug, productId },
      `pp:${slug}:${productId}`
    );

    pruneCache();
  } catch (err) {
    console.error('[ProductDetailPage] Server pre-fetch failed:', err);
  }

  // Product structured data (JSON-LD) for rich results / Google Shopping.
  const product = (initialData as { product: Doc<'products'> } | null)?.product;
  const productJsonLd = product
    ? {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        ...(product.description ? { description: product.description } : {}),
        ...(product.imageKeys && product.imageKeys.length > 0
          ? { image: product.imageKeys.map((k: string) => `${R2_PUBLIC_URL}/${k}`) }
          : {}),
        offers: {
          '@type': 'Offer',
          price: product.salePrice ?? product.price,
          priceCurrency: 'DZD',
          availability:
            product.status === 'out_of_stock'
              ? 'https://schema.org/OutOfStock'
              : 'https://schema.org/InStock',
          url: `https://www.sitedz.com/${slug}/product/${productId}`,
        },
      }
    : null;

  return (
    <>
      {productJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
        />
      )}
      <ProductDetailClient
        slug={slug}
        productId={productId}
        initialData={initialData as never}
      />
    </>
  );
}
