'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation, useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { authClient } from '@/lib/auth-client'
import { useLanguage } from '@/lib/LanguageContext'
import Link from 'next/link'
import Image from 'next/image'
import { trackEvent, sendServerEvent, generateEventId, META_EVENTS } from '@/lib/meta-pixel'
import { gaEvent, GA_EVENTS } from '@/lib/analytics'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import SlugInput from '@/components/ui/SlugInput'
import ImageUpload from '@/components/ui/ImageUpload'
import { getR2PublicUrl } from '@/lib/r2'
import { getStoredReferralCode, clearStoredReferralCode } from '@/lib/referral'

const COLOR_PRESETS = [
  { name: 'Blue', value: '#0054A6' },
  { name: 'Dark', value: '#1a1a2e' },
  { name: 'Red', value: '#dc2626' },
  { name: 'Green', value: '#16a34a' },
  { name: 'Orange', value: '#ea580c' },
  { name: 'Purple', value: '#7c3aed' },
  { name: 'Slate', value: '#475569' },
  { name: 'Rose', value: '#e11d48' },
]

interface WizardProduct {
  name: string
  price: string
  imageKeys: string[]
}

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/--+/g, '-')
    .replace(/^-|-$/g, '')
}

function generateSku(index: number): string {
  return `PROD-${Date.now().toString(36)}-${index}`
}

export default function OnboardingPage() {
  const router = useRouter()
  const { t, language, setLanguage, dir } = useLanguage()
  const { data: session, isPending } = authClient.useSession()

  const upsertSeller = useMutation(api.sellers.upsertSeller)
  const applyReferralCode = useMutation(api.referrals.applyReferralCode)
  const createStorefront = useMutation(api.storefronts.createStorefront)
  const createProduct = useMutation(api.products.createProduct)
  const publishStorefront = useMutation(api.storefronts.publishStorefront)

  const myStorefront = useQuery(api.storefronts.getMyStorefront)

  const [step, setStep] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [error, setError] = useState('')

  // Step 1 state
  const [storeName, setStoreName] = useState('')
  const [phone, setPhone] = useState('')
  const [slug, setSlug] = useState('')
  const [slugManual, setSlugManual] = useState(false)
  const [themeColor, setThemeColor] = useState('#0054A6')
  const [logoKey, setLogoKey] = useState<string[]>([])

  // Step 2 state
  const [products, setProducts] = useState<WizardProduct[]>([
    { name: '', price: '', imageKeys: [] },
  ])

  // Step 3 state
  const [showConfetti, setShowConfetti] = useState(false)
  const [linkCopied, setLinkCopied] = useState(false)
  const [creatingStore, setCreatingStore] = useState(false)

  const w = t.wizard

  // Redirect guards
  useEffect(() => {
    if (!isPending && !session) {
      router.push('/login')
    }
  }, [isPending, session, router])

  useEffect(() => {
    // Skip redirect if we're creating the store or showing the success screen
    if (creatingStore || step === 3) return
    if (myStorefront !== undefined && myStorefront !== null) {
      router.push('/dashboard')
    }
  }, [myStorefront, router, step, creatingStore])

  // Auto-generate slug from store name
  useEffect(() => {
    if (!slugManual) {
      const generated = generateSlug(storeName)
      if (generated) {
        setSlug(generated)
      } else if (!storeName) {
        setSlug('')
      }
    }
  }, [storeName, slugManual])

  // Only block on auth session loading — don't wait for Convex query
  if (isPending) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-slate-200 border-t-[#0054A6] rounded-full animate-spin" />
          <p className="text-sm text-slate-400">{language === 'ar' ? 'جاري التحميل...' : language === 'fr' ? 'Chargement...' : 'Loading...'}</p>
        </div>
      </main>
    )
  }

  if (!session) return null
  // Redirect to dashboard if they already have a storefront (non-blocking check)
  if (myStorefront && step !== 3 && !creatingStore) return null

  const storeUrl = `${slug}.sitedz.com`

  const handleStep1Next = async () => {
    setError('')
    if (!storeName.trim()) {
      setError(w.storeNameRequired)
      return
    }
    if (!slug || slug.length < 3) {
      setError(w.slugRequired)
      return
    }

    try {
      setIsSubmitting(true)
      await upsertSeller({
        name: session.user?.name || 'Seller',
        email: session.user?.email || '',
        phone: phone.trim() || undefined,
        plan: 'basic',
      })

      // Link to referrer if the user arrived via a referral link.
      // Never blocks onboarding — invalid/own/duplicate codes are dropped silently.
      const refCode = getStoredReferralCode()
      if (refCode) {
        try {
          await applyReferralCode({ code: refCode })
        } catch (refErr) {
          console.warn('Referral code not applied:', refErr)
        }
        clearStoredReferralCode()
      }

      setStep(2)
    } catch (err) {
      console.error('Failed to create seller:', err)
      setError(String(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCreateStore = async () => {
    setError('')
    const validProducts = products.filter(
      (p) => p.name.trim() && Number(p.price) > 0
    )
    if (validProducts.length === 0) {
      setError(w.minOneProduct)
      return
    }

    try {
      setIsSubmitting(true)
      setCreatingStore(true)

      // 1. Create storefront
      setStatusMessage(w.creating)
      await createStorefront({
        slug,
        boutiqueName: storeName,
        logoKey: logoKey[0] || undefined,
        theme: { primaryColor: themeColor, accentColor: '#F7941D' },
      })

      // 2. Create products
      setStatusMessage(w.creatingProducts)
      for (let i = 0; i < validProducts.length; i++) {
        const p = validProducts[i]
        await createProduct({
          name: p.name.trim(),
          sku: generateSku(i),
          stock: 99,
          price: Number(p.price),
          imageKeys: p.imageKeys.length > 0 ? p.imageKeys : undefined,
          showOnStorefront: true,
        })
      }

      // 3. Publish
      setStatusMessage(w.almostDone)
      await publishStorefront({ isPublished: true })

      // Track registration
      const eventId = generateEventId()
      trackEvent(META_EVENTS.COMPLETE_REGISTRATION, {
        content_name: 'basic',
        status: true,
      }, eventId)
      sendServerEvent({
        eventName: META_EVENTS.COMPLETE_REGISTRATION,
        eventId,
        sourceUrl: window.location.href,
        userData: {
          email: session.user?.email || undefined,
          firstName: session.user?.name?.split(' ')[0],
        },
        customData: { plan: 'basic' },
      })
      gaEvent(GA_EVENTS.TRIAL_STARTED, { plan: 'basic', products_count: validProducts.length })

      setStep(3)
      setShowConfetti(true)
      setTimeout(() => setShowConfetti(false), 4000)
    } catch (err) {
      console.error('Failed to create store:', err)
      setError(String(err))
    } finally {
      setIsSubmitting(false)
      setStatusMessage('')
    }
  }

  const updateProduct = (index: number, field: keyof WizardProduct, value: string | string[]) => {
    setProducts((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
  }

  const addProduct = () => {
    if (products.length < 5) {
      setProducts((prev) => [...prev, { name: '', price: '', imageKeys: [] }])
    }
  }

  const removeProduct = (index: number) => {
    if (products.length > 1) {
      setProducts((prev) => prev.filter((_, i) => i !== index))
    }
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`https://${storeUrl}`)
    setLinkCopied(true)
    setTimeout(() => setLinkCopied(false), 2000)
  }

  const handleShare = async () => {
    const url = `https://${storeUrl}`
    if (navigator.share) {
      try {
        await navigator.share({ title: storeName, text: w.shareMessage, url })
      } catch { /* user cancelled */ }
    } else {
      handleCopyLink()
    }
  }

  const fontFamily = language === 'ar' ? 'var(--font-cairo), sans-serif' : 'var(--font-outfit), sans-serif'

  const stepLabels = [w.stepBrand, w.stepProducts, w.stepLaunch]

  return (
    <main dir={dir} className="min-h-screen bg-gradient-to-b from-[#f4f8fd] via-slate-50 to-white relative overflow-hidden">
      <style>{`
        @keyframes onb-rise {
          0% { opacity: 0; transform: translateY(16px) scale(0.99); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        .onb-rise { animation: onb-rise 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; }
      `}</style>

      {/* Confetti */}
      {showConfetti && <Confetti />}

      {/* Background */}
      <div className="absolute inset-0 -z-10 pointer-events-none">
        <div className="absolute -top-48 -right-40 w-[520px] h-[520px] rounded-full bg-[#00AEEF]/10 blur-3xl" />
        <div className="absolute top-1/3 -left-48 w-[560px] h-[560px] rounded-full bg-[#0054A6]/10 blur-3xl" />
        <div className="absolute -bottom-48 right-1/4 w-[600px] h-[600px] rounded-full bg-[#F7941D]/10 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.4]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(0,84,166,0.08) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
      </div>

      <div className="max-w-lg mx-auto px-4 py-7 sm:py-12">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Link href="/" className="flex items-center gap-2 group">
            <Image src="/logo.png" alt="SiteDZ" width={40} height={40} className="h-9 w-auto transition-transform group-hover:scale-105" />
            <span className="text-xl font-bold text-[#0054A6]" style={{ fontFamily: 'var(--font-outfit), sans-serif' }}>
              SiteDZ
            </span>
          </Link>
          <button
            onClick={() => setLanguage(language === 'ar' ? 'en' : language === 'en' ? 'fr' : 'ar')}
            className="px-3.5 py-1.5 text-sm font-semibold text-slate-600 hover:text-[#0054A6] bg-white/80 backdrop-blur rounded-full border border-slate-200/80 hover:border-[#0054A6]/40 shadow-sm transition-all"
          >
            {language === 'ar' ? 'EN' : language === 'en' ? 'FR' : 'عربي'}
          </button>
        </div>

        {/* Step indicator */}
        <div className="flex items-start mb-8 px-1">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex-1 flex flex-col items-center relative">
              {/* connector behind the circle */}
              {s < 3 && (
                <div className="absolute top-[18px] start-1/2 w-full h-[3px] rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#22B14C] to-[#22B14C] transition-all duration-500 ease-out"
                    style={{ width: s < step ? '100%' : '0%' }}
                  />
                </div>
              )}
              <div
                className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                  s < step
                    ? 'bg-[#22B14C] text-white shadow-md shadow-[#22B14C]/30'
                    : s === step
                    ? 'bg-[#0054A6] text-white shadow-lg shadow-[#0054A6]/30 ring-4 ring-[#0054A6]/15 scale-110'
                    : 'bg-white text-slate-400 border-2 border-slate-200'
                }`}
              >
                {s < step ? (
                  <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 011.4-1.4l3.3 3.29 6.8-6.79a1 1 0 011.4 0z" clipRule="evenodd" />
                  </svg>
                ) : (
                  s
                )}
              </div>
              <span
                className={`mt-2 text-xs font-semibold transition-colors ${
                  s === step ? 'text-[#0054A6]' : s < step ? 'text-[#22B14C]' : 'text-slate-400'
                }`}
                style={{ fontFamily }}
              >
                {stepLabels[s - 1]}
              </span>
            </div>
          ))}
        </div>

        {/* Step 1: Brand */}
        {step === 1 && (
          <div key="step1" className="onb-rise bg-white/90 backdrop-blur-sm rounded-3xl shadow-xl shadow-slate-300/40 ring-1 ring-slate-200/70 p-6 sm:p-8 space-y-6">
            <div className="text-center">
              <div className="mx-auto mb-3 w-12 h-12 rounded-2xl bg-[#0054A6]/10 flex items-center justify-center">
                <svg className="w-6 h-6 text-[#0054A6]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.994 15.994 0 011.622-3.395m3.42 3.42a15.995 15.995 0 004.764-4.648l3.876-5.814a1.151 1.151 0 00-1.597-1.597L14.146 6.32a15.996 15.996 0 00-4.649 4.763m3.42 3.42a6.776 6.776 0 00-3.42-3.42" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-slate-900" style={{ fontFamily }}>
                {w.step1Title}
              </h1>
              <p className="text-slate-500 mt-1">{w.step1Subtitle}</p>
            </div>

            {/* Store Name */}
            <Input
              id="store-name"
              label={w.storeName}
              placeholder={w.storeNamePlaceholder}
              value={storeName}
              onChange={(e) => {
                setStoreName(e.target.value)
                // If user was in manual mode and clears the name, reset
                if (!e.target.value) setSlugManual(false)
              }}
            />

            {/* Phone (optional) */}
            <Input
              id="seller-phone"
              type="tel"
              inputMode="numeric"
              dir="ltr"
              label={w.phoneLabel}
              placeholder={w.phonePlaceholder}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />

            {/* Slug */}
            <div>
              <label className="block text-sm font-medium text-slate-900 mb-2" style={{ fontFamily: 'var(--font-outfit), sans-serif' }}>
                {w.storeUrl}
              </label>
              <SlugInput
                value={slug}
                onChange={(val) => {
                  setSlug(val)
                  setSlugManual(true)
                }}
              />
            </div>

            {/* Color Presets */}
            <div>
              <label className="block text-sm font-medium text-slate-900 mb-3" style={{ fontFamily: 'var(--font-outfit), sans-serif' }}>
                {w.chooseColor}
              </label>
              <div className="flex flex-wrap gap-3">
                {COLOR_PRESETS.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => setThemeColor(color.value)}
                    className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 ${
                      themeColor === color.value
                        ? 'ring-2 ring-offset-2 ring-slate-900/70 scale-110 shadow-lg'
                        : 'hover:scale-110 hover:shadow-md'
                    }`}
                    style={{ backgroundColor: color.value }}
                    title={color.name}
                  >
                    {themeColor === color.value && (
                      <svg className="w-5 h-5 text-white drop-shadow" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 011.4-1.4l3.3 3.29 6.8-6.79a1 1 0 011.4 0z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Logo Upload */}
            <div>
              <label className="block text-sm font-medium text-slate-900 mb-2" style={{ fontFamily: 'var(--font-outfit), sans-serif' }}>
                {w.uploadLogo}
              </label>
              {logoKey.length === 0 && storeName && (
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center text-white text-xl font-bold"
                    style={{ backgroundColor: themeColor }}
                  >
                    {storeName.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm text-slate-400">
                    {language === 'ar' ? 'الشعار الافتراضي' : language === 'fr' ? 'Logo par défaut' : 'Default logo'}
                  </span>
                </div>
              )}
              <ImageUpload
                id="logo-upload"
                value={logoKey}
                onChange={setLogoKey}
                maxImages={1}
                folder="logos"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                {error}
              </div>
            )}

            <Button
              type="button"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
              onClick={handleStep1Next}
            >
              {isSubmitting ? '...' : w.next}
            </Button>
          </div>
        )}

        {/* Step 2: Products */}
        {step === 2 && (
          <div key="step2" className="onb-rise bg-white/90 backdrop-blur-sm rounded-3xl shadow-xl shadow-slate-300/40 ring-1 ring-slate-200/70 p-6 sm:p-8 space-y-6">
            <div className="text-center">
              <div className="mx-auto mb-3 w-12 h-12 rounded-2xl bg-[#0054A6]/10 flex items-center justify-center">
                <svg className="w-6 h-6 text-[#0054A6]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-slate-900" style={{ fontFamily }}>
                {w.step2Title}
              </h1>
              <p className="text-slate-500 mt-1">{w.step2Subtitle}</p>
            </div>

            <div className="space-y-4">
              {products.map((product, index) => (
                <div
                  key={index}
                  className="border border-slate-200 bg-slate-50/60 rounded-2xl p-4 space-y-3 relative transition-shadow hover:shadow-sm"
                >
                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600">
                      <span className="w-6 h-6 rounded-full bg-[#0054A6]/10 text-[#0054A6] flex items-center justify-center text-xs font-bold">
                        {index + 1}
                      </span>
                      {w.product}
                    </span>
                    {products.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeProduct(index)}
                        className="text-sm font-medium text-red-500 hover:text-red-700 transition-colors"
                      >
                        {w.removeProduct}
                      </button>
                    )}
                  </div>

                  {/* Photo */}
                  <ImageUpload
                    id={`product-upload-${index}`}
                    value={product.imageKeys}
                    onChange={(keys) => updateProduct(index, 'imageKeys', keys)}
                    maxImages={1}
                    folder="products"
                  />

                  {/* Name + Price row */}
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      id={`product-name-${index}`}
                      placeholder={w.productNamePlaceholder}
                      value={product.name}
                      onChange={(e) => updateProduct(index, 'name', e.target.value)}
                    />
                    <Input
                      id={`product-price-${index}`}
                      type="number"
                      placeholder={w.productPricePlaceholder}
                      value={product.price}
                      onChange={(e) => updateProduct(index, 'price', e.target.value)}
                      dir="ltr"
                    />
                  </div>
                </div>
              ))}
            </div>

            {products.length < 5 && (
              <button
                type="button"
                onClick={addProduct}
                className="w-full py-3 flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-2xl text-slate-500 hover:border-[#0054A6] hover:text-[#0054A6] hover:bg-[#0054A6]/5 transition-all text-sm font-semibold"
              >
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 4a1 1 0 011 1v4h4a1 1 0 110 2h-4v4a1 1 0 11-2 0v-4H5a1 1 0 110-2h4V5a1 1 0 011-1z" />
                </svg>
                {w.addAnother}
              </button>
            )}

            <p className="text-center text-sm text-slate-400">{w.addMoreLater}</p>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                {error}
              </div>
            )}

            <div className="flex gap-3">
              <Button
                type="button"
                variant="secondary"
                size="lg"
                className="flex-1"
                disabled={isSubmitting}
                onClick={() => { setError(''); setStep(1) }}
              >
                {w.back}
              </Button>
              <Button
                type="button"
                variant="primary"
                size="lg"
                className="flex-[2]"
                disabled={isSubmitting}
                onClick={handleCreateStore}
              >
                {isSubmitting ? statusMessage || '...' : w.createMyStore}
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Store is Live */}
        {step === 3 && (
          <div key="step3" className="onb-rise bg-white/90 backdrop-blur-sm rounded-3xl shadow-xl shadow-slate-300/40 ring-1 ring-slate-200/70 p-6 sm:p-8 space-y-6 text-center">
            <div>
              <div className="mx-auto mb-3 w-14 h-14 rounded-full bg-[#22B14C]/10 flex items-center justify-center ring-4 ring-[#22B14C]/10">
                <svg className="w-7 h-7 text-[#22B14C]" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 011.4-1.4l3.3 3.29 6.8-6.79a1 1 0 011.4 0z" clipRule="evenodd" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-[#22B14C]" style={{ fontFamily }}>
                {w.step3Title}
              </h1>
              <p className="text-slate-500 mt-1">{w.step3Subtitle}</p>
            </div>

            {/* Phone Mockup */}
            <div className="flex justify-center">
              <div className="w-[220px] rounded-[24px] border-4 border-slate-800 bg-white overflow-hidden shadow-2xl">
                {/* Status bar */}
                <div className="h-6 bg-slate-800" />
                {/* Store header */}
                <div
                  className="px-3 py-2 text-white text-sm font-bold truncate"
                  style={{ backgroundColor: themeColor }}
                >
                  {logoKey[0] ? (
                    <img src={getR2PublicUrl(logoKey[0])} alt="" className="inline h-4 w-4 rounded-full mr-1 object-cover" />
                  ) : (
                    <span
                      className="inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] mr-1"
                      style={{ backgroundColor: 'rgba(255,255,255,0.3)' }}
                    >
                      {storeName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  {storeName}
                </div>
                {/* Product grid mockup */}
                <div className="grid grid-cols-2 gap-1.5 p-2">
                  {products
                    .filter((p) => p.name.trim() && Number(p.price) > 0)
                    .slice(0, 4)
                    .map((p, i) => (
                      <div key={i} className="rounded-lg overflow-hidden border border-slate-100">
                        <div className="aspect-square bg-slate-100 flex items-center justify-center">
                          {p.imageKeys[0] ? (
                            <img
                              src={getR2PublicUrl(p.imageKeys[0])}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-slate-100 flex items-center justify-center">
                              <svg className="w-6 h-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                          )}
                        </div>
                        <div className="p-1">
                          <p className="text-[8px] text-slate-700 truncate">{p.name}</p>
                          <p className="text-[8px] font-bold" style={{ color: themeColor }}>
                            {Number(p.price).toLocaleString()} DA
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            {/* Store URL */}
            <div className="bg-gradient-to-b from-slate-50 to-slate-100/70 border border-slate-200/80 rounded-2xl p-5 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{w.yourStoreUrl}</p>
              <p className="text-lg font-bold text-[#0054A6] break-all" dir="ltr">
                {storeUrl}
              </p>
              <div className="flex gap-2 justify-center">
                <button
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 shadow-sm transition-all"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
                  </svg>
                  {linkCopied ? w.copied : w.copyLink}
                </button>
                <button
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-white rounded-xl text-sm font-semibold shadow-sm hover:opacity-90 transition-all"
                  style={{ backgroundColor: themeColor }}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
                  </svg>
                  {w.share}
                </button>
              </div>
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => router.push('/dashboard')}
            >
              {w.goToDashboard}
            </Button>
          </div>
        )}
      </div>
    </main>
  )
}

/** CSS-only confetti animation — no dependencies */
function Confetti() {
  const colors = ['#0054A6', '#00AEEF', '#F7941D', '#22B14C', '#e11d48', '#7c3aed']
  const pieces = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 0.5,
    duration: 1.5 + Math.random() * 2,
    color: colors[i % colors.length],
    size: 6 + Math.random() * 6,
    rotation: Math.random() * 360,
  }))

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      <style>{`
        @keyframes confetti-fall {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 1; }
          100% { transform: translateY(110vh) rotate(720deg); opacity: 0; }
        }
      `}</style>
      {pieces.map((p) => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            left: `${p.left}%`,
            top: 0,
            width: p.size,
            height: p.size * 0.6,
            backgroundColor: p.color,
            borderRadius: 2,
            animation: `confetti-fall ${p.duration}s ease-in ${p.delay}s forwards`,
          }}
        />
      ))}
    </div>
  )
}
