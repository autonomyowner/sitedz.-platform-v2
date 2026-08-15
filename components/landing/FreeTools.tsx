'use client'

import Link from 'next/link'
import Card from '@/components/ui/Card'
import { useLanguage } from '@/lib/LanguageContext'

export default function FreeTools() {
  const { t } = useLanguage()
  const ft = t.freeTools

  const tools = [
    {
      ...ft.calculator,
      accent: '#22B14C',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#22B14C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <path d="M8 6h8" />
          <path d="M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01" />
        </svg>
      ),
    },
    {
      ...ft.ticket,
      accent: '#F7941D',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#F7941D" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
          <path d="M13 5v14" strokeDasharray="2 2" />
        </svg>
      ),
    },
  ]

  return (
    <section id="free-tools" className="py-24 bg-slate-50">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p
            className="text-[#22B14C] font-semibold tracking-wide uppercase mb-4"
            style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
          >
            {ft.sectionTag}
          </p>
          <h2
            className="text-4xl md:text-5xl font-bold text-[#0054A6]"
            style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
          >
            {ft.sectionTitle}
          </h2>
          <p className="mt-4 text-lg text-slate-600">{ft.sectionDesc}</p>
        </div>

        {/* Two-column cards */}
        <div className="grid md:grid-cols-2 gap-8">
          {tools.map((tool) => (
            <Card key={tool.href} variant="bordered" hover className="flex flex-col">
              <div className="flex flex-col h-full space-y-4">
                <div className="flex items-center gap-3">
                  <div
                    className="inline-flex items-center justify-center w-12 h-12 rounded-xl"
                    style={{ backgroundColor: `${tool.accent}1a` }}
                  >
                    {tool.icon}
                  </div>
                  <span
                    className="text-xs font-bold px-2.5 py-1 rounded-full"
                    style={{ backgroundColor: `${tool.accent}1a`, color: tool.accent }}
                  >
                    {tool.badge}
                  </span>
                </div>

                <h3
                  className="text-2xl font-bold text-[#0054A6]"
                  style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
                >
                  {tool.title}
                </h3>
                <p className="text-slate-600 leading-relaxed">{tool.description}</p>

                <ul className="space-y-3 pt-2">
                  {tool.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="mt-1 flex-shrink-0 w-5 h-5 rounded-full bg-[#22B14C]/10 flex items-center justify-center">
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <path d="M2.5 6L5 8.5L9.5 3.5" stroke="#22B14C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                      <span className="text-slate-700">{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-4 mt-auto">
                  <Link
                    href={tool.href}
                    className="inline-flex items-center justify-center w-full sm:w-auto text-white font-bold px-6 py-3 rounded-xl transition-all hover:brightness-95"
                    style={{ backgroundColor: tool.accent }}
                  >
                    {tool.cta}
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
