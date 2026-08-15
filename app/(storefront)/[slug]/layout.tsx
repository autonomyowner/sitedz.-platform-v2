import type { Metadata } from 'next'
import { ReactNode } from 'react'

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
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params;
  const baseUrl = 'https://www.sitedz.com'

  try {
    const { api } = require('@/convex/_generated/api');
    const storefront = await getConvex().query(api.storefronts.getStorefrontBySlug, { slug });

    if (!storefront) {
      return {
        title: 'Store Not Found | SiteDZ',
      }
    }

    const title = `${storefront.boutiqueName} | SiteDZ`
    const description = storefront.description || `Shop at ${storefront.boutiqueName} on SiteDZ`
    const logoUrl = storefront.logoKey ? `${R2_PUBLIC_URL}/${storefront.logoKey}` : undefined
    // Fall back to the SiteDZ brand image so every store gets a social preview.
    const ogImage = logoUrl || `${baseUrl}/logo.png`

    return {
      title,
      description,
      metadataBase: new URL(baseUrl),
      alternates: {
        canonical: `${baseUrl}/${slug}`,
      },
      openGraph: {
        title: storefront.boutiqueName,
        description,
        url: `${baseUrl}/${slug}`,
        siteName: 'SiteDZ',
        type: 'website',
        images: [{ url: ogImage, width: 512, height: 512, alt: storefront.boutiqueName }],
      },
      twitter: {
        card: 'summary',
        title: storefront.boutiqueName,
        description,
        images: [ogImage],
      },
      ...(storefront.googleSiteVerification
        ? { verification: { google: storefront.googleSiteVerification } }
        : {}),
    }
  } catch {
    return {
      title: `${slug} | SiteDZ`,
    }
  }
}

export default function SlugLayout({ children }: { children: ReactNode }) {
  return children
}
