import { NextRequest, NextResponse } from 'next/server';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import { generateStorefrontConfig, GeneratedConfig } from '@/lib/storefront-ai';
import { fetchAuthQuery } from '@/lib/auth-server';
import { rateLimit } from '@/lib/rate-limit';

let _convex: import('convex/browser').ConvexHttpClient;
function getConvex() {
  if (!_convex) {
    const { ConvexHttpClient } = require('convex/browser');
    _convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  }
  return _convex;
}

export async function POST(request: NextRequest) {
  try {
    if (rateLimit(request, 'storefront-ai', 15)) {
      return NextResponse.json({ error: 'Too many requests. Please slow down.' }, { status: 429 });
    }

    // Resolve the seller from the session — never trust a client-supplied
    // sellerId (would let any logged-in user run paid AI billed to others).
    const seller = await fetchAuthQuery(api.sellers.getCurrentSellerProfile, {});
    if (!seller) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!seller.isActivated) {
      return NextResponse.json(
        { error: 'This feature requires activation. Contact support.' },
        { status: 403 }
      );
    }
    const sellerId = seller._id as Id<'sellers'>;

    const body = await request.json();
    const { prompt, previousConfig } = body;

    if (!prompt) {
      return NextResponse.json(
        { error: 'Missing required field: prompt' },
        { status: 400 }
      );
    }

    // Fetch storefront data from Convex
    const [storefront, products, categories] = await Promise.all([
      getConvex().query(api.storefronts.getStorefrontBySeller, {
        sellerId,
      }),
      getConvex().query(api.products.getProductsBySeller, {
        sellerId,
      }),
      getConvex().query(api.categories.getCategoriesBySeller, {
        sellerId,
      }),
    ]);

    // Generate AI configuration
    const result = await generateStorefrontConfig(
      prompt,
      {
        storefront: storefront || null,
        products: products || [],
        categories: categories || [],
        seller,
      },
      previousConfig as GeneratedConfig | undefined
    );

    if (!result.success) {
      return NextResponse.json(
        {
          error: 'Failed to generate design',
          details: result.errors,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      config: result.config,
      warnings: result.warnings,
    });
  } catch (error) {
    console.error('Storefront AI API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
