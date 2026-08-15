import { NextRequest, NextResponse } from 'next/server';
import { sendConversionsEvent } from '@/lib/meta-conversions';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { eventId, email, phone, value, currency, sellerId } = body;

    if (!eventId || !email) {
      return NextResponse.json({ error: 'Missing eventId or email' }, { status: 400 });
    }

    const result = await sendConversionsEvent({
      eventName: 'Purchase',
      eventId,
      sourceUrl: 'https://www.sitedz.com/offer',
      userData: {
        email,
        phone: phone || undefined,
      },
      customData: {
        content_name: 'Founder Offer 6000DA',
        content_category: 'Activation',
        value: value ?? 6000,
        currency: currency || 'DZD',
        seller_id: sellerId,
      },
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
