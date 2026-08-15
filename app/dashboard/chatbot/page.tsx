'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useLanguage } from '@/lib/LanguageContext'
import { localText } from '@/lib/translations'
import DashboardLayout from '@/components/dashboard/DashboardLayout'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { ToggleSwitch } from '@/components/ui/ToggleSwitch'
import { sellerIsPaid } from '@/lib/sellerAccess'
import FounderOfferGate from '@/components/dashboard/FounderOfferGate'

type Personality = 'friendly' | 'professional' | 'casual'
type SalesIntensity = 'gentle' | 'balanced' | 'aggressive'

export default function ChatbotPage() {
  const router = useRouter()
  const { t, language } = useLanguage()
  const seller = useQuery(api.sellers.getCurrentSellerProfile)
  const chatbot = useQuery(api.chatbot.getChatbot)
  const conversations = useQuery(api.chatbot.getConversations, {})
  const knowledge = useQuery(api.chatbot.getKnowledge, {})
  const learningStats = useQuery(api.chatbotLearning.getLearningStats)
  const upsertChatbot = useMutation(api.chatbot.upsertChatbot)
  const toggleChatbot = useMutation(api.chatbot.toggleChatbot)

  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isSavingSales, setIsSavingSales] = useState(false)
  const [isTogglingBot, setIsTogglingBot] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    greeting: '',
    personality: 'friendly' as Personality,
    isEnabled: false,
  })
  const [salesData, setSalesData] = useState({
    intensity: 'balanced' as SalesIntensity,
    autoFollowUp: false,
    maxDiscountPercent: 0,
  })

  // Initialize form data when chatbot loads
  useEffect(() => {
    if (chatbot) {
      setFormData({
        name: chatbot.name,
        greeting: chatbot.greeting,
        personality: chatbot.personality,
        isEnabled: chatbot.isEnabled,
      })
      if (chatbot.salesSettings) {
        setSalesData({
          intensity: chatbot.salesSettings.intensity || 'balanced',
          autoFollowUp: chatbot.salesSettings.autoFollowUp || false,
          maxDiscountPercent: chatbot.salesSettings.maxDiscountPercent || 0,
        })
      }
    }
  }, [chatbot])

  if (seller === undefined || chatbot === undefined) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">{t.dashboard.loading}</div>
      </div>
    )
  }

  if (seller === null) {
    router.push('/onboarding')
    return null
  }

  if (seller && !sellerIsPaid(seller)) {
    return (
      <DashboardLayout seller={seller} title={t.chatbot.aiAssistant}>
        <FounderOfferGate />
      </DashboardLayout>
    )
  }

  const handleToggle = async () => {
    setIsTogglingBot(true)
    try {
      if (!chatbot) {
        // First time enabling - save with default values
        await handleSave()
      } else {
        await toggleChatbot({ isEnabled: !chatbot.isEnabled })
      }
    } finally {
      setIsTogglingBot(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await upsertChatbot({
        name: formData.name || localText(language, { ar: 'مساعد التسوق', en: 'Shopping Assistant', fr: 'Assistant d\'achat' }),
        greeting: formData.greeting || localText(language, { ar: 'مرحباً! كيف يمكنني مساعدتك اليوم؟', en: 'Hello! How can I help you today?', fr: 'Bonjour ! Comment puis-je vous aider ?' }),
        personality: formData.personality,
        isEnabled: formData.isEnabled,
      })
      setIsEditing(false)
    } catch (error) {
      console.error('Failed to save chatbot:', error)
    }
    setIsSaving(false)
  }

  const handleSaveSales = async () => {
    if (!chatbot) return
    setIsSavingSales(true)
    try {
      await upsertChatbot({
        name: chatbot.name,
        greeting: chatbot.greeting,
        personality: chatbot.personality,
        isEnabled: chatbot.isEnabled,
        salesSettings: {
          intensity: salesData.intensity,
          autoFollowUp: salesData.autoFollowUp,
          maxDiscountPercent: salesData.maxDiscountPercent > 0 ? salesData.maxDiscountPercent : undefined,
        },
      })
    } catch (error) {
      console.error('Failed to save sales settings:', error)
    }
    setIsSavingSales(false)
  }

  // Calculate stats
  const activeChats = conversations?.filter(c => c.status === 'active').length || 0
  const handoffChats = conversations?.filter(c => c.status === 'handoff').length || 0
  const knowledgeCount = knowledge?.length || 0

  const personalityOptions: { value: Personality; label: string }[] = [
    { value: 'friendly', label: t.chatbot.friendly },
    { value: 'professional', label: t.chatbot.professional },
    { value: 'casual', label: t.chatbot.casual },
  ]

  return (
    <DashboardLayout
      seller={seller}
      title={t.chatbot.aiAssistant}
      subtitle={t.chatbot.manageAI}
    >
      <div className="max-w-4xl space-y-4 lg:space-y-6">
        {/* Quick Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
          <Card className="p-3 lg:p-4">
            <p className="text-xs lg:text-sm text-slate-500">{t.chatbot.conversationsToday}</p>
            <p className="text-xl lg:text-2xl font-bold text-[#0054A6]">{activeChats}</p>
          </Card>
          <Card className="p-3 lg:p-4">
            <p className="text-xs lg:text-sm text-slate-500">{t.chatbot.waitingForReply}</p>
            <p className="text-xl lg:text-2xl font-bold text-[#F7941D]">{handoffChats}</p>
          </Card>
          <Card className="p-3 lg:p-4">
            <p className="text-xs lg:text-sm text-slate-500">{t.chatbot.questionsAnswered}</p>
            <p className="text-xl lg:text-2xl font-bold text-[#22B14C]">{knowledgeCount}</p>
          </Card>
          <Card className="p-3 lg:p-4">
            <p className="text-xs lg:text-sm text-slate-500">{t.dashboard.status}</p>
            <p className={`text-xl lg:text-2xl font-bold ${chatbot?.isEnabled ? 'text-[#22B14C]' : 'text-slate-400'}`}>
              {chatbot?.isEnabled ? t.chatbot.enabled : t.chatbot.disabled}
            </p>
          </Card>
        </div>

        {/* Main Settings Card */}
        <Card className="p-4 lg:p-6">
          <div className="flex items-center justify-between mb-4 lg:mb-6">
            <h2 className="text-base lg:text-lg font-bold text-[#0054A6]" style={{ fontFamily: 'var(--font-outfit)' }}>
              {t.chatbot.botName}
            </h2>
            {!isEditing && chatbot && (
              <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
                {t.dashboard.edit}
              </Button>
            )}
          </div>

          {/* Toggle Switch */}
          <div className="flex items-center justify-between p-3 lg:p-4 bg-slate-50 rounded-xl mb-4 lg:mb-6">
            <div>
              <p className="font-medium text-slate-900 text-sm lg:text-base">{t.chatbot.enableChatbot}</p>
              <p className="text-xs lg:text-sm text-slate-500">
                {chatbot?.isEnabled
                  ? localText(language, { ar: 'المساعد يظهر في متجرك', en: 'Assistant is visible on your storefront', fr: 'L\'assistant est visible sur votre boutique' })
                  : localText(language, { ar: 'المساعد مخفي عن العملاء', en: 'Assistant is hidden from customers', fr: 'L\'assistant est masqué pour les clients' })
                }
              </p>
            </div>
            <ToggleSwitch
              checked={!!chatbot?.isEnabled}
              onChange={handleToggle}
              disabled={isTogglingBot}
              loading={isTogglingBot}
              ariaLabel={chatbot?.isEnabled ? t.chatbot.enabled : t.chatbot.disabled}
            />
          </div>

          {/* Settings Form */}
          {(isEditing || !chatbot) ? (
            <div className="space-y-4">
              <Input
                id="botName"
                label={t.chatbot.botName}
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder={t.chatbot.botNamePlaceholder}
              />
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {t.chatbot.greeting}
                </label>
                <textarea
                  value={formData.greeting}
                  onChange={(e) => setFormData({ ...formData, greeting: e.target.value })}
                  placeholder={t.chatbot.greetingPlaceholder}
                  className="w-full px-3 lg:px-4 py-2 lg:py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#0054A6] focus:border-transparent outline-none resize-none text-sm lg:text-base"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  {t.chatbot.personality}
                </label>
                <div className="grid grid-cols-3 gap-2 lg:gap-3">
                  {personalityOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, personality: option.value })}
                      className={`p-2 lg:p-3 rounded-xl border-2 text-sm lg:text-base transition-all ${
                        formData.personality === option.value
                          ? 'border-[#0054A6] bg-[#0054A6]/5 text-[#0054A6]'
                          : 'border-slate-200 hover:border-slate-300 text-slate-600'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                {chatbot && (
                  <Button variant="ghost" onClick={() => setIsEditing(false)}>
                    {t.dashboard.cancel}
                  </Button>
                )}
                <Button variant="primary" onClick={handleSave} disabled={isSaving}>
                  {isSaving ? t.dashboard.saving : t.dashboard.save}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-sm text-slate-500">{t.chatbot.botName}</p>
                <p className="font-medium text-slate-900">{chatbot.name}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">{t.chatbot.greeting}</p>
                <p className="font-medium text-slate-900">{chatbot.greeting}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500">{t.chatbot.personality}</p>
                <p className="font-medium text-slate-900">
                  {personalityOptions.find(p => p.value === chatbot.personality)?.label}
                </p>
              </div>
            </div>
          )}
        </Card>

        {/* Sales Settings Card */}
        {chatbot && (
          <Card className="p-4 lg:p-6">
            <div className="flex items-center justify-between mb-4 lg:mb-6">
              <h2 className="text-base lg:text-lg font-bold text-[#0054A6]" style={{ fontFamily: 'var(--font-outfit)' }}>
                {localText(language, { ar: 'إعدادات البيع', en: 'Sales Settings', fr: 'Param\u00e8tres de vente' })}
              </h2>
            </div>

            {/* Sales Intensity */}
            <div className="mb-4 lg:mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                {localText(language, { ar: 'شدة البيع', en: 'Sales Intensity', fr: 'Intensit\u00e9 de vente' })}
              </label>
              <p className="text-xs text-slate-500 mb-3">
                {localText(language, {
                  ar: 'تحكم في مدى إلحاح المساعد في اقتراح المنتجات',
                  en: 'Controls how aggressively the assistant suggests products',
                  fr: 'Contr\u00f4le l\'agressivit\u00e9 des suggestions de produits',
                })}
              </p>
              <div className="grid grid-cols-3 gap-2 lg:gap-3">
                {([
                  { value: 'gentle' as SalesIntensity, label: localText(language, { ar: 'لطيف', en: 'Gentle', fr: 'Doux' }) },
                  { value: 'balanced' as SalesIntensity, label: localText(language, { ar: 'متوازن', en: 'Balanced', fr: '\u00c9quilibr\u00e9' }) },
                  { value: 'aggressive' as SalesIntensity, label: localText(language, { ar: 'قوي', en: 'Aggressive', fr: 'Agressif' }) },
                ]).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setSalesData({ ...salesData, intensity: option.value })}
                    className={`p-2 lg:p-3 rounded-xl border-2 text-sm lg:text-base transition-all ${
                      salesData.intensity === option.value
                        ? 'border-[#0054A6] bg-[#0054A6]/5 text-[#0054A6]'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Auto Follow-up Toggle */}
            <div className="flex items-center justify-between p-3 lg:p-4 bg-slate-50 rounded-xl mb-4 lg:mb-6">
              <div>
                <p className="font-medium text-slate-900 text-sm lg:text-base">
                  {localText(language, { ar: 'متابعة تلقائية', en: 'Auto Follow-up', fr: 'Suivi automatique' })}
                </p>
                <p className="text-xs lg:text-sm text-slate-500">
                  {localText(language, {
                    ar: 'تذكير العميل بالسلة المتروكة',
                    en: 'Remind customers about abandoned carts',
                    fr: 'Rappeler les clients pour les paniers abandonn\u00e9s',
                  })}
                </p>
              </div>
              <button
                onClick={() => setSalesData({ ...salesData, autoFollowUp: !salesData.autoFollowUp })}
                className={`relative w-12 lg:w-14 h-6 lg:h-7 rounded-full transition-colors`}
                style={{ backgroundColor: salesData.autoFollowUp ? '#22B14C' : '#cbd5e1' }}
              >
                <div
                  className={`absolute top-0.5 lg:top-1 w-5 lg:w-5 h-5 lg:h-5 rounded-full bg-white shadow transition-transform ${
                    salesData.autoFollowUp
                      ? (language === 'ar' ? 'translate-x-1' : 'translate-x-7 lg:translate-x-8')
                      : (language === 'ar' ? 'translate-x-6 lg:translate-x-8' : 'translate-x-1')
                  }`}
                />
              </button>
            </div>

            {/* Max Discount */}
            <div className="mb-4 lg:mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                {localText(language, { ar: 'أقصى خصم يمكن عرضه', en: 'Maximum discount bot can offer', fr: 'Remise maximale offerte par le bot' })}
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={salesData.maxDiscountPercent}
                  onChange={(e) => setSalesData({ ...salesData, maxDiscountPercent: Math.min(50, Math.max(0, parseInt(e.target.value) || 0)) })}
                  className="w-24 px-3 lg:px-4 py-2 lg:py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#0054A6] focus:border-transparent outline-none text-sm lg:text-base"
                />
                <span className="text-sm text-slate-500">%</span>
                <span className="text-xs text-slate-400">
                  {localText(language, { ar: '(0 = بدون خصم)', en: '(0 = no discount)', fr: '(0 = pas de remise)' })}
                </span>
              </div>
            </div>

            {/* Save Button */}
            <Button variant="primary" onClick={handleSaveSales} disabled={isSavingSales}>
              {isSavingSales ? t.dashboard.saving : t.dashboard.save}
            </Button>
          </Card>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 lg:gap-4">
          <Link href="/dashboard/chatbot/training">
            <Card className="p-4 lg:p-6 hover:shadow-md transition-shadow cursor-pointer group">
              <h3 className="font-bold text-slate-900 mb-1 group-hover:text-[#0054A6] transition-colors text-sm lg:text-base">
                {t.chatbot.training}
              </h3>
              <p className="text-xs lg:text-sm text-slate-500">
                {t.chatbot.trainYourBot}
              </p>
            </Card>
          </Link>
          <Link href="/dashboard/chatbot/knowledge">
            <Card className="p-4 lg:p-6 hover:shadow-md transition-shadow cursor-pointer group">
              <h3 className="font-bold text-slate-900 mb-1 group-hover:text-[#0054A6] transition-colors text-sm lg:text-base">
                {t.chatbot.knowledge}
              </h3>
              <p className="text-xs lg:text-sm text-slate-500">
                {knowledgeCount} {localText(language, { ar: 'معلومة', en: 'entries', fr: 'entrées' })}
              </p>
            </Card>
          </Link>
          <Link href="/dashboard/chatbot/chats">
            <Card className="p-4 lg:p-6 hover:shadow-md transition-shadow cursor-pointer group relative">
              <h3 className="font-bold text-slate-900 mb-1 group-hover:text-[#0054A6] transition-colors text-sm lg:text-base">
                {t.chatbot.liveChats}
              </h3>
              <p className="text-xs lg:text-sm text-slate-500">
                {activeChats + handoffChats} {localText(language, { ar: 'محادثة نشطة', en: 'active', fr: 'actives' })}
              </p>
              {handoffChats > 0 && (
                <span className="absolute top-3 lg:top-4 right-3 lg:right-4 w-2 h-2 lg:w-3 lg:h-3 bg-[#F7941D] rounded-full animate-pulse" />
              )}
            </Card>
          </Link>
          <Link href="/dashboard/chatbot/whatsapp">
            <Card className="p-4 lg:p-6 hover:shadow-md transition-shadow cursor-pointer group relative">
              <h3 className="font-bold text-slate-900 mb-1 group-hover:text-[#22B14C] transition-colors text-sm lg:text-base">
                WhatsApp
              </h3>
              <p className="text-xs lg:text-sm text-slate-500">
                {localText(language, { ar: 'ربط واتساب', en: 'Connect', fr: 'Connecter' })}
              </p>
            </Card>
          </Link>
          <Link href="/dashboard/chatbot/learning">
            <Card className="p-4 lg:p-6 hover:shadow-md transition-shadow cursor-pointer group relative">
              <h3 className="font-bold text-slate-900 mb-1 group-hover:text-[#0054A6] transition-colors text-sm lg:text-base">
                {localText(language, { ar: 'التعلم', en: 'Learning', fr: 'Apprentissage' })}
              </h3>
              <p className="text-xs lg:text-sm text-slate-500">
                {learningStats?.pending || 0} {localText(language, { ar: 'بانتظار المراجعة', en: 'pending', fr: 'en attente' })}
              </p>
              {(learningStats?.pending || 0) > 0 && (
                <span className="absolute top-3 lg:top-4 right-3 lg:right-4 w-2 h-2 lg:w-3 lg:h-3 bg-[#22B14C] rounded-full animate-pulse" />
              )}
            </Card>
          </Link>
        </div>
      </div>
    </DashboardLayout>
  )
}
