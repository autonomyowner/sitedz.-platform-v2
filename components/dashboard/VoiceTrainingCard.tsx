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
