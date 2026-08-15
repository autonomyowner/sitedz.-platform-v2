'use client'

import Link from 'next/link'
import Button from '@/components/ui/Button'
import { useLanguage } from '@/lib/LanguageContext'
import { authClient } from '@/lib/auth-client'
import { useEffect, useState } from 'react'

export default function Hero() {
  const { t, dir, language } = useLanguage()
  const { data: session } = authClient.useSession()
  const isSignedIn = !!session
  const [visibleWords, setVisibleWords] = useState(0)

  useEffect(() => {
    const timers = [
      setTimeout(() => setVisibleWords(1), 300),
      setTimeout(() => setVisibleWords(2), 700),
      setTimeout(() => setVisibleWords(3), 1100),
    ]
    return () => timers.forEach(clearTimeout)
  }, [])

  return (
    <section className="relative min-h-screen flex items-center pt-20 overflow-hidden">
      {/* Background Decorations */}
      <div className="absolute inset-0 -z-10">
        {/* Large circle */}
        <div className={`absolute -top-40 w-[600px] h-[600px] rounded-full bg-[#00AEEF]/5 ${dir === 'rtl' ? '-left-40' : '-right-40'}`} />
        {/* Small circle */}
        <div className={`absolute top-1/2 w-[300px] h-[300px] rounded-full bg-[#F7941D]/5 ${dir === 'rtl' ? '-right-20' : '-left-20'}`} />
        {/* Grid pattern */}
        <div className="absolute bottom-0 left-0 right-0 h-1/2 opacity-[0.03]"
          style={{
            backgroundImage: `
              linear-gradient(to right, #0054A6 1px, transparent 1px),
              linear-gradient(to bottom, #0054A6 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px'
          }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Text Content */}
          <div className={`space-y-8 ${dir === 'rtl' ? 'lg:order-1' : ''}`}>
            <div className="space-y-4">
              <p
                className="text-[#F7941D] font-semibold tracking-wide uppercase opacity-0 animate-fade-in-up"
                style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
              >
                {t.hero.tagline}
              </p>
              <h1
                className="text-5xl md:text-6xl lg:text-7xl font-bold text-[#0054A6] leading-tight"
                style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
              >
                <span
                  className="inline-block transition-all duration-700 ease-out"
                  style={{
                    opacity: visibleWords >= 1 ? 1 : 0,
                    transform: visibleWords >= 1 ? 'translateY(0)' : 'translateY(30px)',
                  }}
                >
                  {t.hero.title1}
                </span>
                <br />
                <span
                  className="inline-block text-[#00AEEF] transition-all duration-700 ease-out"
                  style={{
                    opacity: visibleWords >= 2 ? 1 : 0,
                    transform: visibleWords >= 2 ? 'translateY(0)' : 'translateY(30px)',
                  }}
                >
                  {t.hero.title2}
                </span>
                <br />
                <span
                  className="inline-block transition-all duration-700 ease-out"
                  style={{
                    opacity: visibleWords >= 3 ? 1 : 0,
                    transform: visibleWords >= 3 ? 'translateY(0) scale(1)' : 'translateY(30px) scale(0.95)',
                  }}
                >
                  {t.hero.title3}
                </span>
              </h1>
              {/* Keyword-rich SEO heading — visible H2 carries the search intent
                  the slogan H1 doesn't ("create online store in Algeria"). */}
              <h2 className={`text-2xl md:text-3xl font-semibold text-slate-800 opacity-0 animate-fade-in-up stagger-2 ${dir === 'rtl' ? 'max-w-xl' : 'max-w-lg'}`}>
                {t.hero.seoHeading}
              </h2>
              <p className={`text-xl text-slate-600 opacity-0 animate-fade-in-up stagger-2 ${dir === 'rtl' ? 'max-w-xl' : 'max-w-lg'}`}>
                {t.hero.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-4 opacity-0 animate-fade-in-up stagger-3">
              <Link href={isSignedIn ? "/dashboard" : "/signup"}>
                <Button variant="primary" size="lg">
                  {isSignedIn ? t.nav.dashboard : t.hero.startTrial}
                </Button>
              </Link>
              <Link href="#how-it-works">
                <Button variant="outline" size="lg">
                  {t.hero.seeHow}
                </Button>
              </Link>
            </div>

            {/* Trust indicators */}
            <div className="flex items-center gap-6 pt-4 opacity-0 animate-fade-in-up stagger-4">
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold text-[#22B14C]" style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}>100%</span>
                <span className="text-slate-600 text-sm">{t.hero.trustBadge}</span>
              </div>
            </div>
          </div>

          {/* Hero — cinematic 3D half-circle arc of real SiteDZ storefronts */}
          <div className={`relative hidden lg:flex items-center justify-center min-h-[600px] ${dir === 'rtl' ? 'lg:order-2' : ''}`}>
            {/* Cinematic radial glow behind the arc */}
            <div
              className="absolute inset-0 -z-10"
              style={{
                background:
                  'radial-gradient(circle at 50% 42%, rgba(0,174,239,0.18) 0%, rgba(0,84,166,0.10) 32%, transparent 62%)',
              }}
            />

            <div className="hero-arc-stage w-full h-[600px] flex items-center justify-center">
              <div className="hero-arc relative w-[480px] h-[560px] animate-arc-reveal">
                {/* Left phone — back of the arc, tilted inward */}
                <div
                  className="absolute z-10"
                  style={{
                    left: '-2%',
                    top: '2%',
                    width: '185px',
                    transform: 'translateZ(-70px) rotateY(30deg) rotateZ(-5deg)',
                  }}
                >
                  <div className="phone-drift-a">
                    <img
                      src="/transpert-hero/2.webp"
                      alt="Watches storefront on SiteDZ"
                      className="w-full h-auto"
                      style={{ filter: 'drop-shadow(0 30px 45px rgba(15,23,42,0.32))' }}
                    />
                  </div>
                </div>

                {/* Right phone — back of the arc, tilted inward */}
                <div
                  className="absolute z-10"
                  style={{
                    right: '-2%',
                    top: '2%',
                    width: '185px',
                    transform: 'translateZ(-70px) rotateY(-30deg) rotateZ(5deg)',
                  }}
                >
                  <div className="phone-drift-c">
                    <img
                      src="/transpert-hero/3.webp"
                      alt="Products storefront on SiteDZ"
                      className="w-full h-auto"
                      style={{ filter: 'drop-shadow(0 30px 45px rgba(15,23,42,0.32))' }}
                    />
                  </div>
                </div>

                {/* Center phone — front of the arc, hero focus */}
                <div
                  className="absolute z-30 left-1/2 bottom-0"
                  style={{
                    width: '235px',
                    transform: 'translateX(-50%) translateZ(70px)',
                  }}
                >
                  <div className="phone-drift-b">
                    <img
                      src="/transpert-hero/5.webp"
                      alt="Fashion storefront on SiteDZ"
                      className="w-full h-auto"
                      fetchPriority="high"
                      decoding="async"
                      style={{ filter: 'drop-shadow(0 40px 60px rgba(15,23,42,0.42))' }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
