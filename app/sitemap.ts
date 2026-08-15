import type { MetadataRoute } from 'next'
import { SEO_CITIES } from '@/lib/seo/cities'
import { BLOG_POSTS } from '@/lib/blog/posts'
import { LEGAL_DOCS } from '@/lib/legal/content'

let _convex: import('convex/browser').ConvexHttpClient;
function getConvex() {
  if (!_convex) {
    const { ConvexHttpClient } = require('convex/browser');
    _convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  }
  return _convex;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://www.sitedz.com'

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/offer`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    // COD profit calculator (public, ungated lead-gen tool)
    {
      url: `${baseUrl}/hasba`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    // Shipping ticket generator (public, ungated, multi-provider)
    {
      url: `${baseUrl}/ticket`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/ticket/faq`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/ticket/comment-utiliser`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/ticket/format-etiquette`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    // SEO content
    {
      url: `${baseUrl}/blog`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.6,
    },
  ]

  // Blog articles
  const blogPages: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(post.datePublished),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }))

  // City landing pages (local SEO)
  const cityPages: MetadataRoute.Sitemap = SEO_CITIES.map((c) => ({
    url: `${baseUrl}/villes/${c.slug}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }))

  // Legal pages
  const legalPages: MetadataRoute.Sitemap = LEGAL_DOCS.map((d) => ({
    url: `${baseUrl}/legal/${d.slug}`,
    lastModified: new Date(d.updated),
    changeFrequency: 'yearly' as const,
    priority: 0.3,
  }))

  // Dynamic storefront pages + their products & categories
  try {
    const { api } = require('../convex/_generated/api');
    const slugs: { slug: string; updatedAt: number }[] = await getConvex().query(api.storefronts.listPublishedSlugs, {});

    const storefrontPages: MetadataRoute.Sitemap = slugs.map((sf) => ({
      url: `${baseUrl}/${sf.slug}`,
      lastModified: new Date(sf.updatedAt),
      changeFrequency: 'daily' as const,
      priority: 0.7,
    }))

    let productPages: MetadataRoute.Sitemap = []
    let categoryPages: MetadataRoute.Sitemap = []
    try {
      const paths: {
        products: { slug: string; productId: string; updatedAt: number }[];
        categories: { slug: string; categorySlug: string; updatedAt: number }[];
      } = await getConvex().query(api.publicOrders.listPublishedProductPaths, {});

      productPages = paths.products.map((p) => ({
        url: `${baseUrl}/${p.slug}/product/${p.productId}`,
        lastModified: new Date(p.updatedAt),
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      }))

      categoryPages = paths.categories.map((c) => ({
        url: `${baseUrl}/${c.slug}/c/${c.categorySlug}`,
        lastModified: new Date(c.updatedAt),
        changeFrequency: 'weekly' as const,
        priority: 0.5,
      }))
    } catch {
      // Product/category enumeration is best-effort — fall back to store homepages.
    }

    return [...staticPages, ...blogPages, ...cityPages, ...legalPages, ...storefrontPages, ...productPages, ...categoryPages]
  } catch {
    return [...staticPages, ...blogPages, ...cityPages, ...legalPages]
  }
}
