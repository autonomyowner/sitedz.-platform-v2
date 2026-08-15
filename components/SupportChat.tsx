'use client'

// Human + AI support chat — DeepSeek via OpenRouter
import { useState, useRef, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useLanguage } from '@/lib/LanguageContext'
import { Id } from '@/convex/_generated/dataModel'

function generateSessionId() {
  return 'chat_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36)
}

const ALLOWED_PATHS = [
  '/',
  '/dashboard',
  '/login',
  '/signup',
  '/onboarding',
  '/admin',
]

export function SupportChat() {
  const pathname = usePathname()
  const { language, dir } = useLanguage()

  const shouldShow = ALLOWED_PATHS.some(path =>
    path === '/' ? pathname === '/' : pathname.startsWith(path)
  )

  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [chatId, setChatId] = useState<Id<"chats"> | null>(null)
  const [aiThinking, setAiThinking] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const lastAIRequestRef = useRef<string | null>(null)

  const getOrCreateChat = useMutation(api.chat.getOrCreateChat)
  const sendMessage = useMutation(api.chat.sendMessage)
  const existingChat = useQuery(
    api.chat.getChatBySession,
    sessionId ? { sessionId } : 'skip'
  )
  const messages = useQuery(
    api.chat.getMessages,
    chatId && sessionId ? { chatId, sessionId } : 'skip'
  )

  const t = {
    ar: {
      title: 'دعم SiteDZ',
      subtitle: 'مدعوم بـ AI',
      placeholder: 'اكتب سؤالك...',
      send: 'إرسال',
      greeting: 'سلام خوي! أنا جعيفر، الذكاء الاصطناعي تاع الدعم. واش نقدر نعاونك؟ كاين أي حاجة على ماخزني تحب تعرفها؟',
      thinking: 'جعيفر يفكر...',
      online: 'متصل',
      aiBadge: 'AI',
      reset: 'محادثة جديدة',
    },
    en: {
      title: 'SiteDZ Support',
      subtitle: 'AI-powered',
      placeholder: 'Ask me anything...',
      send: 'Send',
      greeting: "Hi! I'm Djaafar, the AI support agent. How can I help you build your store with SiteDZ?",
      thinking: 'Djaafar is thinking...',
      online: 'Online',
      aiBadge: 'AI',
      reset: 'New chat',
    },
    fr: {
      title: 'Support SiteDZ',
      subtitle: 'Propulsé par IA',
      placeholder: 'Posez votre question...',
      send: 'Envoyer',
      greeting: "Salut ! Je suis Djaafar, l'agent IA. Comment puis-je vous aider à créer votre boutique ?",
      thinking: 'Djaafar réfléchit...',
      online: 'En ligne',
      aiBadge: 'IA',
      reset: 'Nouvelle discussion',
    },
  }

  const texts = t[language]

  useEffect(() => {
    try {
      const stored = localStorage.getItem('sitedz-chat-session')
      if (stored) {
        setSessionId(stored)
      } else {
        const newSession = generateSessionId()
        localStorage.setItem('sitedz-chat-session', newSession)
        setSessionId(newSession)
      }
    } catch {
      setSessionId(generateSessionId())
    }
  }, [])

  useEffect(() => {
    if (existingChat) {
      setChatId(existingChat._id)
    }
  }, [existingChat])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, aiThinking])

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  // Auto-trigger AI reply when the latest message is from the user.
  // Guarded by lastAIRequestRef so we don't fire repeatedly for the same message.
  useEffect(() => {
    if (!chatId || !messages || messages.length === 0) return
    const last = messages[messages.length - 1]
    if (last.sender !== 'user') return
    const fingerprint = `${last._id}`
    if (lastAIRequestRef.current === fingerprint) return
    lastAIRequestRef.current = fingerprint

    setAiThinking(true)
    fetch('/api/support-ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chatId,
        history: messages.map((m) => ({ sender: m.sender, content: m.content })),
      }),
    })
      .catch((err) => console.error('AI reply failed:', err))
      .finally(() => setAiThinking(false))
  }, [messages, chatId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || !sessionId) return

    const messageContent = input.trim()
    setInput('')

    try {
      let currentChatId = chatId
      if (!currentChatId) {
        currentChatId = await getOrCreateChat({ sessionId })
        setChatId(currentChatId)
      }

      await sendMessage({
        chatId: currentChatId,
        content: messageContent,
      })
    } catch (error) {
      console.error('Failed to send message:', error)
    }
  }

  // Start a fresh conversation: drop the old session (and its persisted
  // history) and mint a new one. Clears any stale messages from earlier tests.
  const handleReset = () => {
    const newSession = generateSessionId()
    try {
      localStorage.setItem('sitedz-chat-session', newSession)
    } catch {
      // ignore storage failures — state reset below still applies
    }
    lastAIRequestRef.current = null
    setChatId(null)
    setSessionId(newSession)
    setInput('')
  }

  const hasMessages = messages && messages.length > 0

  if (!shouldShow) {
    return null
  }

  return (
    <>
      {/* Chat Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 ${dir === 'rtl' ? 'left-6' : 'right-6'} z-50 w-14 h-14 rounded-full bg-[#0054A6] hover:bg-[#00AEEF] text-white shadow-lg transition-all duration-300 flex items-center justify-center`}
        aria-label="Open Support Chat"
      >
        {isOpen ? (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        )}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div
          className={`fixed bottom-24 ${dir === 'rtl' ? 'left-6' : 'right-6'} z-50 w-[360px] max-w-[calc(100vw-48px)] bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200`}
          style={{ direction: dir }}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0054A6] to-[#00AEEF] p-4 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-lg leading-tight">{texts.title}</h3>
                <div className="flex items-center gap-2 text-xs text-white/80 mt-0.5">
                  <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
                  {texts.online} · {texts.subtitle}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleReset}
                  title={texts.reset}
                  aria-label={texts.reset}
                  className="flex items-center gap-1 px-2 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[10px] font-medium transition-colors"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  {texts.reset}
                </button>
                <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-semibold tracking-wider">
                  {texts.aiBadge}
                </span>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="h-80 overflow-y-auto p-4 space-y-4 bg-slate-50">
            {!hasMessages && (
              <div className="flex justify-start">
                <div className="max-w-[85%] px-4 py-2.5 rounded-2xl text-sm bg-white text-slate-800 shadow-sm border border-slate-100 rounded-bl-sm">
                  {texts.greeting}
                </div>
              </div>
            )}

            {messages?.map((msg) => {
              const isUser = msg.sender === 'user'
              return (
                <div
                  key={msg._id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[#0054A6] text-white rounded-br-sm'
                        : 'bg-white text-slate-800 shadow-sm border border-slate-100 rounded-bl-sm'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              )
            })}

            {/* AI typing indicator */}
            {aiThinking && (
              <div className="flex justify-start">
                <div className="max-w-[85%] px-4 py-3 rounded-2xl text-sm bg-white text-slate-500 shadow-sm border border-slate-100 rounded-bl-sm flex items-center gap-2">
                  <span className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </span>
                  <span className="text-xs">{texts.thinking}</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-slate-100">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={texts.placeholder}
                className="flex-1 px-4 py-2.5 rounded-full border border-slate-200 focus:border-[#00AEEF] focus:outline-none text-sm"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="px-5 py-2.5 bg-[#F7941D] hover:bg-[#D35400] disabled:bg-slate-300 text-white rounded-full text-sm font-medium transition-colors"
              >
                {texts.send}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
