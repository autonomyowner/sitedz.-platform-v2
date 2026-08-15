'use client'

import Card from '@/components/ui/Card'
import { useLanguage } from '@/lib/LanguageContext'

export default function Features() {
  const { t } = useLanguage()

  return (
    <section id="features" className="relative py-24 bg-slate-50 overflow-hidden">
      {/* Electric orange ambient backlight */}
      <div className="absolute inset-0 -z-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[70%] h-[60%] bg-orange-500/10 rounded-full blur-[140px]" />
        <div className="absolute top-1/4 left-[15%] w-72 h-72 bg-amber-400/15 rounded-full blur-[100px]" />
        <div className="absolute bottom-1/4 right-[15%] w-72 h-72 bg-orange-600/15 rounded-full blur-[100px]" />
      </div>
      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p
            className="text-[#F7941D] font-semibold tracking-wide uppercase mb-4"
            style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
          >
            {t.features.sectionTag}
          </p>
          <h2
            className="text-4xl md:text-5xl font-bold text-[#0054A6]"
            style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
          >
            {t.features.sectionTitle}
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            {t.features.sectionDesc}
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {t.features.items.map((feature, index) => (
            <Card
              key={index}
              variant="bordered"
              hover
              className="group !border-orange-200/60 transition-all duration-300 hover:!border-orange-400/70 hover:-translate-y-1 hover:shadow-[0_8px_40px_-6px_rgba(247,148,29,0.45)]"
            >
              <div className="space-y-4">
                <span
                  className="text-5xl font-bold text-[#F7941D]/30 group-hover:text-[#FF7A00]/70 transition-colors"
                  style={{ fontFamily: 'var(--font-outfit), sans-serif', textShadow: '0 0 18px rgba(247,148,29,0.0)' }}
                >
                  {feature.number}
                </span>
                <h3
                  className="text-xl font-bold text-[#0054A6]"
                  style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
                >
                  {feature.title}
                </h3>
                <p className="text-slate-600">
                  {feature.description}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
