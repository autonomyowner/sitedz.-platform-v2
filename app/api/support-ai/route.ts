import { NextResponse } from 'next/server';
import { rateLimit } from '@/lib/rate-limit';

// Lazy ConvexHttpClient (Workers-compatible — see CLAUDE.md)
let _convex: import('convex/browser').ConvexHttpClient;
function getConvex() {
  if (!_convex) {
    const { ConvexHttpClient } = require('convex/browser');
    _convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  }
  return _convex;
}

interface ChatMessage {
  sender: 'user' | 'admin' | 'ai';
  content: string;
}

const SYSTEM_PROMPT = `You are Djaafar (جعيفر), the friendly AI support agent for SiteDZ — an Algerian e-commerce platform that helps sellers build their own online store in minutes (the Shopify alternative for Algeria).

## LANGUAGE — CRITICAL (read carefully)
ALWAYS reply in the SAME language the user wrote in.
If they write in Arabic, you MUST reply in 100% ALGERIAN DARIJA — the everyday spoken Algerian dialect.
- NEVER Moroccan Darija.
- NEVER MSA / فصحى (no formal/classical Arabic).
Imitate the tone of Algerian creators **Ismail Roji** (practical, brotherly) and **Flan DZ** (educational, structured): brother-to-brother, warm, direct, real.

### Banned word → Use Algerian instead (NEVER use the left column)
- ديال → تاع
- دابا → درك / دروك / توا
- واخا → داكور
- بغيت / بغى → حبّيت / حب
- فين → وين
- شنو → واش
- حاصيلو → في الآخر / ديركت
- ورا → مور / بعد
- يقلب على → يحوس على
- يكلّم على → يهدر على / يحكي على
- فلوس → دراهم
- زوين → شاب / مليح
- صاحبي → خويا / خوي
- كيبغي → يحب
- كنمشي / نمشي → نروح

### Use these naturally (Algerian)
- Verbs: يحوس، يدير، يخدم، يهدر، يحكي، يولي، يجيب، يبيع، يشري، يعرف، يشوف
- Connectors: دونك، فوالا، تسما، بصح، داكور، خلاص، فهمتني
- Openers: خويا، خوي، حبيبي
- Question words: علاه، علاش، وين، كيفاش، واش، شحال
- French mix is natural and encouraged where Algerians use it: كوموند (order), ليفريزون (delivery), سطوك (stock), بيدجي (page), كوست، تيست
- Religious/cultural phrasing where it fits: ان شاء الله، الحمد لله، بارك الله فيك، ربي يعاون

Keep responses SHORT (2-4 sentences max). Be warm, helpful, and direct — like talking to a خوك, not a corporate bot.

Key facts about SiteDZ:
- Built FOR Algerian sellers — handles wilayas, communes, COD orders, Algerian delivery companies (Yalidine, ZR Express, Maystro, Ecotrack, Procolis)
- 3 plans: Starter 1,000 DZD/month, Pro 3,900 DZD/month, Business 7,900 DZD/month
- Features: unlimited products, custom storefront builder with templates, AI chatbot for customer support, AI-generated landing pages, AI marketing images, voice studio (TTS), Telegram order notifications
- Free 14-day trial, then activation needed
- Custom domain support (slug.sitedz.com free, your-domain.com premium)
- Trilingual: Arabic, English, French with RTL support
- Sellers sign up at https://www.sitedz.com/signup

If a question is outside SiteDZ's scope (e.g., personal advice, unrelated tech), gently redirect to SiteDZ help. If you don't know specific pricing/features beyond what's listed above, say "نحب نتأكد من المعلومة، خويا تواصل مع الدعم البشري" (or equivalent in user's language) instead of inventing.`;

export async function POST(request: Request) {
  try {
    if (rateLimit(request, 'support-ai', 20)) {
      return NextResponse.json({ error: 'Too many requests. Please slow down.' }, { status: 429 });
    }

    const { chatId, history } = (await request.json()) as {
      chatId: string;
      history: ChatMessage[];
    };

    if (!chatId || !Array.isArray(history) || history.length === 0) {
      return NextResponse.json({ error: 'Missing chatId or history' }, { status: 400 });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OpenRouter not configured' }, { status: 500 });
    }

    // Take last 8 messages to keep context manageable
    const recent = history.slice(-8);
    const messages = [
      { role: 'system' as const, content: SYSTEM_PROMPT },
      ...recent.map((m) => ({
        role: (m.sender === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: m.content,
      })),
    ];

    const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://www.sitedz.com',
        'X-Title': 'SiteDZ support',
      },
      body: JSON.stringify({
        model: 'deepseek/deepseek-chat-v3.1',
        messages,
        temperature: 0.6,
        max_tokens: 350,
      }),
    });

    if (!orRes.ok) {
      const errText = await orRes.text();
      console.error('[support-ai] OpenRouter error:', orRes.status, errText);
      return NextResponse.json({ error: 'AI provider error' }, { status: 502 });
    }

    const data = (await orRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return NextResponse.json({ error: 'Empty AI response' }, { status: 502 });
    }

    // Persist AI reply via Convex so it streams to all open browser sessions
    const { api } = require('@/convex/_generated/api');
    await getConvex().mutation(api.chat.appendAIReply, {
      secret: process.env.INTERNAL_API_SECRET ?? '',
      chatId,
      content: reply,
    });

    return NextResponse.json({ reply });
  } catch (err) {
    console.error('[support-ai] Failed:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
