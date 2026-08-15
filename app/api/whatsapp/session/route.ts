import { NextRequest, NextResponse } from 'next/server';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';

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
    // Server-to-server only: the self-hosted WhatsApp bridge must present the
    // shared secret. Without this, anyone could overwrite any seller's session.
    const secret = process.env.INTERNAL_API_SECRET;
    if (!secret || request.headers.get('x-internal-secret') !== secret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { sellerId, status, phoneNumber } = await request.json();

    await getConvex().mutation(api.whatsappSessions.upsertSession, {
      secret,
      sellerId: sellerId as Id<'sellers'>,
      status,
      phoneNumber,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('WhatsApp session update error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
