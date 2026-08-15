# Voice Training for Chatbot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let sellers train their storefront chatbot by speaking Darija — record voice, transcribe via Groq Whisper, save the (editable) transcript as one bot-knowledge entry.

**Architecture:** A new Next.js API route forwards recorded audio to Groq `whisper-large-v3` and returns Arabic text. A new self-contained client component (`VoiceTrainingCard`) records audio with the browser-native `MediaRecorder`, posts it to the route, shows the transcript in an editable textarea, and saves it via the existing `addKnowledge` Convex mutation. The card is rendered on the existing training page above the category buttons. No schema changes, no new dependencies.

**Tech Stack:** Next.js 15 App Router, React 19, Convex, Groq Whisper STT (REST), browser `MediaRecorder`, Cloudflare Workers runtime.

---

## Notes for the implementer

- **No test framework exists in this repo** (no vitest/jest/playwright; zero `*.test.*` files). Do NOT add one for this feature. Verification gates are `npm run lint`, a production build, and manual browser testing — this matches the repo's actual practice (see `app/api/voice-studio/route.ts`, which ships without unit tests).
- **Auth pattern for API routes:** copy `app/api/voice-studio/route.ts` — use `isAuthenticated()` + `fetchAuthQuery(api.sellers.getCurrentSellerProfile)` from `@/lib/auth-server`, then check `seller.isActivated`. Do NOT use `ConvexHttpClient` here (the auth-server helpers handle Convex).
- **Trilingual text:** every user-facing string uses `localText(language, { ar, en, fr })` from `@/lib/translations`. Arabic strings MUST be Algerian Darija (see `CLAUDE.md` banned-words table), NOT MSA, NOT Moroccan.
- **Existing mutation reused:** `api.chatbot.addKnowledge` takes `{ category, question, answer, keywords }` and is gated by `requirePaidSeller` server-side (`convex/chatbot.ts:170`).

---

## File Structure

- **Create:** `app/api/chatbot/transcribe/route.ts` — STT proxy to Groq. One responsibility: audio in → Arabic text out, with auth + validation.
- **Create:** `components/dashboard/VoiceTrainingCard.tsx` — self-contained record → transcribe → review → save UI. Owns all recording state.
- **Modify:** `app/dashboard/chatbot/training/page.tsx` — render `<VoiceTrainingCard language={language} />` above the category selection.
- **Modify:** `.dev.vars` — add `GROQ_API_KEY` for local dev (gitignored).
- **Config (prod):** set `GROQ_API_KEY` as a Cloudflare Workers secret.

---

## Task 1: Configure the GROQ_API_KEY secret

**Files:**
- Modify: `.dev.vars` (gitignored — local dev only)
- Prod: Cloudflare Workers secret (no file)

- [ ] **Step 1: Add the key to local dev vars**

Append this line to `D:\sitedz\.dev.vars` (create the file if it doesn't exist). Use the key the user provided in chat:

```
GROQ_API_KEY=<your-groq-api-key>
```

- [ ] **Step 2: Confirm `.dev.vars` is gitignored**

Run: `git check-ignore .dev.vars`
Expected output: `.dev.vars` (means it IS ignored — good). If it prints nothing, STOP and add `.dev.vars` to `.gitignore` before continuing — the key must never be committed.

- [ ] **Step 3: Set the production Workers secret**

Run (paste the same key when prompted, or pipe it):

```bash
npx wrangler secret put GROQ_API_KEY
```

Expected: prompts for the secret value, then "Success! Uploaded secret GROQ_API_KEY".

- [ ] **Step 4: No commit for this task** — `.dev.vars` is gitignored and the Workers secret is remote. Nothing to commit.

---

## Task 2: Create the transcription API route

**Files:**
- Create: `app/api/chatbot/transcribe/route.ts`
- Reference pattern: `app/api/voice-studio/route.ts`

- [ ] **Step 1: Write the route**

Create `app/api/chatbot/transcribe/route.ts` with exactly this content:

```typescript
import { isAuthenticated, fetchAuthQuery } from '@/lib/auth-server';
import { NextResponse } from 'next/server';
import { api } from '@/convex/_generated/api';

// ~15MB — far above a 2-minute webm recording, but blocks abuse
const MAX_AUDIO_BYTES = 15 * 1024 * 1024;

export async function POST(request: Request) {
  try {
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
```

- [ ] **Step 2: Lint the new file**

Run: `npm run lint`
Expected: no errors for `app/api/chatbot/transcribe/route.ts`.

- [ ] **Step 3: Manual smoke test (auth gate)**

Start dev servers (`npm run dev` + `npx convex dev` in separate terminals). While logged OUT, run:

```bash
curl -i -X POST http://localhost:3000/api/chatbot/transcribe
```

Expected: `401 Unauthorized` (proves the auth gate works). A 400/500 instead means the gate is being skipped — fix before continuing.

- [ ] **Step 4: Commit**

```bash
git add app/api/chatbot/transcribe/route.ts
git commit -m "Add Groq Whisper transcription API route for voice training"
```

---

## Task 3: Create the VoiceTrainingCard component

**Files:**
- Create: `components/dashboard/VoiceTrainingCard.tsx`

- [ ] **Step 1: Write the component**

Create `components/dashboard/VoiceTrainingCard.tsx` with exactly this content:

```tsx
'use client'

import { useState, useRef } from 'react'
import { useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { localText, Language } from '@/lib/translations'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'

const MAX_RECORDING_MS = 120000 // 2 minutes

type VoiceState = 'idle' | 'recording' | 'transcribing' | 'review' | 'saving'

export default function VoiceTrainingCard({ language }: { language: Language }) {
  const addKnowledge = useMutation(api.chatbot.addKnowledge)
  const [state, setState] = useState<VoiceState>('idle')
  const [transcript, setTranscript] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [elapsed, setElapsed] = useState(0)

  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimers = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    if (autoStopRef.current) clearTimeout(autoStopRef.current)
    timerRef.current = null
    autoStopRef.current = null
  }

  const stopTracks = () => {
    recorderRef.current?.stream.getTracks().forEach((t) => t.stop())
  }

  const transcribe = async (blob: Blob) => {
    setState('transcribing')
    try {
      const form = new FormData()
      form.append('file', blob, 'recording.webm')
      const res = await fetch('/api/chatbot/transcribe', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'failed')
      const text = (data.text || '').trim()
      if (!text) {
        setError(localText(language, {
          ar: 'ما سمعنا والو. عاود سجّل من جديد.',
          en: 'No speech detected. Record again.',
          fr: 'Aucune parole détectée. Réenregistrez.',
        }))
        setState('idle')
        return
      }
      setTranscript(text)
      setState('review')
    } catch {
      setError(localText(language, {
        ar: 'فشل التحويل. عاود حاول مرة أخرى.',
        en: 'Transcription failed. Try again.',
        fr: 'Échec de la transcription. Réessayez.',
      }))
      setState('idle')
    }
  }

  const startRecording = async () => {
    setError(null)
    setSaved(false)
    setTranscript('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      chunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.onstop = () => {
        clearTimers()
        stopTracks()
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        void transcribe(blob)
      }
      recorderRef.current = recorder
      recorder.start()
      setState('recording')
      setElapsed(0)
      timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000)
      autoStopRef.current = setTimeout(() => {
        if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
      }, MAX_RECORDING_MS)
    } catch {
      setError(localText(language, {
        ar: 'ما قدرناش نوصلو للميكرو. سمح بالإذن وعاود.',
        en: 'Could not access microphone. Allow permission and try again.',
        fr: "Impossible d'accéder au micro. Autorisez et réessayez.",
      }))
      setState('idle')
    }
  }

  const stopRecording = () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
  }

  const save = async () => {
    if (!transcript.trim()) return
    setState('saving')
    try {
      await addKnowledge({
        category: 'general',
        question: localText(language, { ar: 'معلومات صوتية', en: 'Voice info', fr: 'Info vocale' }),
        answer: transcript.trim(),
        keywords: [],
      })
      setTranscript('')
      setSaved(true)
      setState('idle')
    } catch {
      setError(localText(language, {
        ar: 'فشل الحفظ. عاود حاول.',
        en: 'Save failed. Try again.',
        fr: "Échec de l'enregistrement. Réessayez.",
      }))
      setState('review')
    }
  }

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  return (
    <Card className="p-4 mb-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold text-slate-700">
          {localText(language, {
            ar: 'درّب البوت بصوتك',
            en: 'Train the bot with your voice',
            fr: 'Entraînez le bot avec votre voix',
          })}
        </h3>
      </div>
      <p className="text-sm text-slate-500 mb-3">
        {localText(language, {
          ar: 'احكي على متجرك (التوصيل، الإرجاع، الدفع...) والبوت يحفظ المعلومة ويرد بيها على الكليون.',
          en: 'Speak about your store (delivery, returns, payment...) and the bot will use it to answer customers.',
          fr: 'Parlez de votre boutique (livraison, retours, paiement...) et le bot répondra aux clients avec.',
        })}
      </p>

      {state === 'idle' && (
        <Button variant="primary" onClick={startRecording} className="rounded-full">
          🎙️ {localText(language, { ar: 'ابدأ التسجيل', en: 'Start recording', fr: "Démarrer l'enregistrement" })}
        </Button>
      )}

      {state === 'recording' && (
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-2 text-red-600 text-sm font-medium">
            <span className="w-3 h-3 rounded-full bg-red-600 animate-pulse" />
            {fmt(elapsed)} / 2:00
          </span>
          <Button variant="secondary" onClick={stopRecording} className="rounded-full">
            {localText(language, { ar: 'وقّف', en: 'Stop', fr: 'Arrêter' })}
          </Button>
        </div>
      )}

      {state === 'transcribing' && (
        <p className="text-sm text-slate-500 animate-pulse">
          {localText(language, { ar: 'جاري التحويل...', en: 'Transcribing...', fr: 'Transcription...' })}
        </p>
      )}

      {(state === 'review' || state === 'saving') && (
        <div className="space-y-3">
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            dir="rtl"
            rows={4}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#0054A6] focus:border-transparent outline-none text-sm"
            placeholder={localText(language, { ar: 'النص...', en: 'Transcript...', fr: 'Transcription...' })}
          />
          <p className="text-xs text-slate-400">
            {localText(language, {
              ar: 'صحّح أي غلطة قبل ما تحفظ.',
              en: 'Fix any mistakes before saving.',
              fr: "Corrigez les erreurs avant d'enregistrer.",
            })}
          </p>
          <div className="flex gap-2">
            <Button variant="primary" onClick={save} disabled={!transcript.trim() || state === 'saving'} className="rounded-full">
              {state === 'saving'
                ? '...'
                : localText(language, { ar: 'احفظ في معرفة البوت', en: 'Save to bot knowledge', fr: 'Enregistrer' })}
            </Button>
            <Button variant="ghost" onClick={() => { setTranscript(''); setState('idle') }} disabled={state === 'saving'} className="rounded-full">
              {localText(language, { ar: 'إلغاء', en: 'Cancel', fr: 'Annuler' })}
            </Button>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
      {saved && state === 'idle' && (
        <p className="text-sm text-[#22B14C] mt-2">
          {localText(language, { ar: 'تم الحفظ! البوت ولّى يعرف هاد المعلومة.', en: 'Saved! The bot now knows this.', fr: 'Enregistré ! Le bot le sait maintenant.' })}
        </p>
      )}
    </Card>
  )
}
```

- [ ] **Step 2: Lint the new file**

Run: `npm run lint`
Expected: no errors for `components/dashboard/VoiceTrainingCard.tsx`.

- [ ] **Step 3: Commit**

```bash
git add components/dashboard/VoiceTrainingCard.tsx
git commit -m "Add VoiceTrainingCard component (record, transcribe, edit, save)"
```

---

## Task 4: Wire the card into the training page

**Files:**
- Modify: `app/dashboard/chatbot/training/page.tsx`

- [ ] **Step 1: Add the import**

In `app/dashboard/chatbot/training/page.tsx`, add this import alongside the other component imports (near line 14, after the `FounderOfferGate` import):

```tsx
import VoiceTrainingCard from '@/components/dashboard/VoiceTrainingCard'
```

- [ ] **Step 2: Render the card above the category Chat Interface**

Find the Progress Bar `Card` block (the `{/* Progress Bar */}` comment near line 358). Insert the voice card immediately AFTER the closing `</Card>` of the progress bar and BEFORE the `{/* Chat Interface */}` comment:

```tsx
        {/* Voice Training */}
        <VoiceTrainingCard language={language} />

        {/* Chat Interface */}
```

The surrounding context should read:

```tsx
          </div>
        </Card>

        {/* Voice Training */}
        <VoiceTrainingCard language={language} />

        {/* Chat Interface */}
        <Card className="overflow-hidden">
```

- [ ] **Step 3: Lint**

Run: `npm run lint`
Expected: no errors for `app/dashboard/chatbot/training/page.tsx`.

- [ ] **Step 4: Production build (Workers-runtime sanity)**

Run: `set NODE_OPTIONS=--max-old-space-size=4096 && npm run build`
Expected: build completes with no type errors. (`page.tsx` already imports `language` from `useLanguage()`, so `VoiceTrainingCard language={language}` type-checks.)

- [ ] **Step 5: Commit**

```bash
git add app/dashboard/chatbot/training/page.tsx
git commit -m "Render VoiceTrainingCard on chatbot training page"
```

---

## Task 5: End-to-end manual verification

**Files:** none (verification only)

- [ ] **Step 1: Run dev servers**

Two terminals: `npm run dev` and `npx convex dev`.

- [ ] **Step 2: Walk the happy path**

1. Log in as an **activated** seller who has a chatbot set up.
2. Go to `/dashboard/chatbot/training`.
3. Click "ابدأ التسجيل" / "Start recording", allow mic permission.
4. Speak a sentence of Algerian Darija (e.g. "التوصيل للجزائر العاصمة 400 دينار، يوصل في يومين").
5. Click "وقّف" / "Stop".
6. Confirm a transcript appears in the editable textarea within a few seconds.
7. Edit a word, then click "احفظ في معرفة البوت" / "Save to bot knowledge".
8. Confirm the green "تم الحفظ" / "Saved!" message.

Expected: each step works without console errors.

- [ ] **Step 3: Verify the bot uses the knowledge**

Open the seller's public storefront, open the chatbot widget, and ask the question you just trained (e.g. "شحال التوصيل للعاصمة؟"). Confirm the bot answers using the saved info. (The knowledge flows through `lib/ai.ts` `buildSystemPrompt` → `chatbotKnowledge`.)

- [ ] **Step 4: Verify error paths**

- Deny mic permission → confirm the friendly mic-permission error shows.
- Record < 1 second of silence → confirm the "no speech detected" message shows (or a transcript; both acceptable).

- [ ] **Step 5: Deploy**

No `convex/` files changed, so no Convex deploy needed. The `GROQ_API_KEY` Workers secret was set in Task 1. Push to `main` (CI/CD auto-deploys to Cloudflare Workers per `.github/workflows/deploy.yml`):

```bash
git push origin main
```

Expected: GitHub Actions deploy workflow runs green; voice training works on https://www.sitedz.com.

---

## Self-Review

**Spec coverage:**
- STT API route (spec §1) → Task 2 ✓
- Voice UI on training page (spec §2) → Tasks 3 + 4 ✓ (extracted into `VoiceTrainingCard` for a focused file, an intentional improvement over inlining into the already-large `page.tsx`)
- Secret config (spec §3) → Task 1 ✓
- Raw-blob save to `chatbotKnowledge` general entry → Task 3 `save()` ✓
- Editable transcript before save → Task 3 textarea ✓
- 2-min recording cap → Task 3 `MAX_RECORDING_MS` + auto-stop ✓
- Error handling table (spec §Error Handling) → Task 3 covers mic-denied, empty transcript, Groq error, save error; route covers missing file/key/oversize ✓
- Customers stay text, no TTS → nothing added on the customer side ✓

**Placeholder scan:** No TBD/TODO; all code blocks are complete and copy-pasteable.

**Type consistency:** `VoiceState` union used consistently; `addKnowledge` call matches the mutation signature (`category, question, answer, keywords`) at `convex/chatbot.ts:170`; `VoiceTrainingCard` prop `language: Language` matches `useLanguage()` output passed in Task 4.

**Deviation from default TDD:** Repo has no test harness; verification is lint + build + manual (Task 2 Step 3, Task 4 Step 4, Task 5). Called out at the top so this is a conscious choice, not an omission.
