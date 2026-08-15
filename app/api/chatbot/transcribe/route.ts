import { isAuthenticated, fetchAuthQuery } from '@/lib/auth-server';
import { NextResponse } from 'next/server';
import { api } from '@/convex/_generated/api';
import { rateLimit } from '@/lib/rate-limit';

// ~15MB — far above a 2-minute webm recording, but blocks abuse
const MAX_AUDIO_BYTES = 15 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    if (rateLimit(request, 'chatbot-transcribe', 20)) {
      return NextResponse.json({ error: 'Too many requests. Please slow down.' }, { status: 429 });
    }

    const authenticated = await isAuthenticated();
    if (!authenticated) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Same gate as the training page (sellerIsPaid === isActivated)
    const seller = await fetchAuthQuery(api.sellers.getCurrentSellerProfile);
    if (!seller || !seller.isActivated) {
      return NextResponse.json(
        { error: 'This feature requires activation. Contact support.' },
        { status: 403 }
      );
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      console.error('GROQ_API_KEY not set');
      return NextResponse.json({ error: 'Transcription not configured' }, { status: 500 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'Missing audio file' }, { status: 400 });
    }
    if (file.size === 0) {
      return NextResponse.json({ error: 'Empty audio file' }, { status: 400 });
    }
    if (file.size > MAX_AUDIO_BYTES) {
      return NextResponse.json({ error: 'Audio too large' }, { status: 400 });
    }

    // Forward to Groq Whisper (Algerian Darija transcribed as Arabic script)
    const groqForm = new FormData();
    groqForm.append('file', file, 'recording.webm');
    groqForm.append('model', 'whisper-large-v3');
    groqForm.append('language', 'ar');
    groqForm.append('response_format', 'json');

    const groqRes = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: groqForm,
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      console.error('Groq transcription error:', groqRes.status, errText);
      return NextResponse.json({ error: 'Transcription failed' }, { status: 502 });
    }

    const data = await groqRes.json();
    const text = (data.text || '').trim();

    return NextResponse.json({ text });
  } catch (error) {
    console.error('Transcribe error:', error);
    return NextResponse.json({ error: 'Failed to transcribe audio' }, { status: 500 });
  }
}
