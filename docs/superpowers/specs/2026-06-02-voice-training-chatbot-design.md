# Voice Training for Chatbot — Design

**Date:** 2026-06-02
**Status:** Approved

## Problem

Sellers train their storefront AI chatbot by typing answers in `/dashboard/chatbot/training`.
Typing long answers in Darija is slow and friction-heavy. Sellers want to **speak** their
store info instead — explain shipping, returns, payment, etc. out loud — and have it become
bot knowledge that the chatbot uses to answer customers.

## Scope

**In scope:** Seller-side voice training. Seller speaks → transcribe → save as bot knowledge.

**Out of scope (YAGNI):**
- Customer voice chat on the storefront (customers stay text-only).
- Text-to-speech bot replies (no TTS for this feature).
- AI auto-structuring transcript into Q&A pairs (raw blob only, per decision).

## Decisions

| Question | Decision |
|---|---|
| Who speaks / where | Seller, in `/dashboard/chatbot/training` |
| Voice → knowledge shape | Raw transcript saved as **one** `chatbotKnowledge` blob entry |
| STT provider | **Groq** `whisper-large-v3` (`gsk_` key, REST, Workers-compatible) |
| Whisper Darija errors | Editable textarea — seller corrects transcript before saving |
| Recording cap | ~2 min per recording (keeps Groq fast + cheap) |
| Schema changes | None — reuse `chatbotKnowledge` table + `addKnowledge` mutation |
| New deps | None — browser-native `MediaRecorder` |

## Architecture

Three pieces.

### 1. STT API route — `app/api/chatbot/transcribe/route.ts`

- `POST` accepts an audio blob via `multipart/form-data` (field `file`).
- Forwards to Groq:
  `POST https://api.groq.com/openai/v1/audio/transcriptions`
  - `Authorization: Bearer ${GROQ_API_KEY}`
  - form fields: `file`, `model=whisper-large-v3`, `language=ar`, `response_format=json`
- Returns `{ text: string }` on success; `{ error }` + appropriate status on failure.
- Workers-compatible: pure `fetch`, no AWS SDK, no `ConvexHttpClient` (no Convex call needed here).
- Validate: reject if no file, or file too large (cap matches ~2 min audio).
- Errors handled: missing key → 500 with clear message; Groq non-200 → surface a friendly error.

### 2. Voice UI on training page — `app/dashboard/chatbot/training/page.tsx`

Add a **Voice Training** section above the existing category buttons. Does not alter the
existing text-based question/answer flow.

State + flow:
1. Mic button toggles record / stop via `MediaRecorder` (capture `audio/webm` or browser default).
2. On stop: build a `Blob`, `POST` to `/api/chatbot/transcribe`.
3. Show returned transcript in an **editable `<textarea>`** so seller can fix Whisper mistakes.
4. "Save to bot knowledge" button calls existing `addKnowledge` mutation:
   - `category: 'general'`
   - `question:` localized label (ar: "معلومات صوتية", en: "Voice info", fr: "Info vocale")
   - `answer:` the (edited) transcript
   - `keywords: []`
5. After save: clear the textarea, show a confirmation in the existing chat message stream.

UI states to handle: idle, recording (with elapsed timer + 2-min auto-stop), transcribing
(spinner), transcript-ready (editable + save), saving, error (retry).

Trilingual labels via `localText()` (ar/en/fr) per repo i18n convention.

Mic permission: request on first record; if denied, show a clear message.

### 3. Secret config — `GROQ_API_KEY`

- Cloudflare Workers: `npx wrangler secret put GROQ_API_KEY`
- Local dev: add to `.dev.vars` (gitignored)
- **Never** committed to git or placed in any tracked file.

## Data Flow

```
Seller speaks (Darija)
   │  MediaRecorder
   ▼
audio Blob ──POST /api/chatbot/transcribe──▶ Groq whisper-large-v3
                                                   │
                            { text } (Arabic) ◀────┘
   │
   ▼
editable textarea (seller corrects)
   │  Save
   ▼
addKnowledge({ category:'general', question:'معلومات صوتية', answer: transcript })
   │
   ▼
chatbotKnowledge row ──▶ read by lib/ai.ts buildSystemPrompt ──▶ bot answers customers
```

## Error Handling

| Failure | Behavior |
|---|---|
| Mic permission denied | Friendly message, stay in idle |
| No audio captured | Disable save, prompt to re-record |
| `GROQ_API_KEY` missing | Route returns 500; UI shows generic error |
| Groq API non-200 / timeout | UI shows error + retry button; recording preserved |
| Empty transcript | Prompt seller to re-record or type instead |
| Recording > 2 min | Auto-stop at cap, then transcribe what was captured |

## Testing

- API route: file present → forwards correctly; missing file → 400; missing key → 500;
  Groq error → surfaced. (Mock the Groq `fetch`.)
- UI: record→transcribe→edit→save happy path; permission-denied path; Groq-error path.
- Manual: speak real Darija, confirm transcript quality, confirm bot answers a customer
  question using the saved blob.

## Files Touched

- **New:** `app/api/chatbot/transcribe/route.ts`
- **Edit:** `app/dashboard/chatbot/training/page.tsx`
- **Config:** `.dev.vars` (local), Workers secret (prod)
- **No** Convex schema or mutation changes.
