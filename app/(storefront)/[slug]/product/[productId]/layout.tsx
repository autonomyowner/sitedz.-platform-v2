import type { Metadata } from 'next'
import { ReactNode } from 'react'
import { Id } from '@/convex/_generated/dataModel'

const R2_PUBLIC_URL = process.env.NEXT_PUBLIC_R2_PUBLIC_URL || 'https://cdn.sitedz.com';

let _convex: import('convex/browser').ConvexHttpClient;
function getConvex() {
  if (!_convex) {
    const { ConvexHttpClient } = require('convex/browser');
    _convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  }
  return _convex;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; productId: string }>
}): Promise<Metadata> {
  const { slug, productId } = await params;
  const baseUrl = 'https://www.sitedz.com'

  try {
    const { api } = require('@/convex/_generated/api');
    const data = await getConvex().query(api.publicOrders.getPublicProduct, {
      slug,
      productId: productId as Id<'products'>,
    });

    if (!data) {
      return { title: 'Product Not Found | SiteDZ' }
    }

    const { product, storefront } = data;
    const title = `${product.name} | ${storefront.boutiqueName}`
    const description = product.description || `${product.name} - Shop at ${storefront.boutiqueName}`
    const imageUrl = product.imageKeys?.[0] ? `${R2_PUBLIC_URL}/${product.imageKeys[0]}` : undefined
    const price = product.salePrice ?? product.price

    return {
      title,
      description,
      metadataBase: new URL(baseUrl),
      alternates: {
        canonical: `${baseUrl}/${slug}/product/${productId}`,
      },
      openGraph: {
        title: product.name,
        description,
        url: `${baseUrl}/${slug}/product/${productId}`,
        siteName: 'SiteDZ',
        type: 'website',
        ...(imageUrl && {
          images: [{ url: imageUrl, width: 800, height: 800, alt: product.name }],
        }),
      },
      twitter: {
        card: imageUrl ? 'summary_large_image' : 'summary',
        title: product.name,
        description,
        ...(imageUrl && { images: [imageUrl] }),
      },
      other: {
        'product:price:amount': String(price),
        'product:price:currency': 'DZD',
      },
    }
  } catch {
    return { title: `Product | SiteDZ` }
  }
}

export default function ProductLayout({ children }: { children: ReactNode }) {
  return children
}
