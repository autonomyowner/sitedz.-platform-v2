'use client'

import { useState } from 'react'
import Link from 'next/link'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { useLanguage } from '@/lib/LanguageContext'

// 20% off when billed yearly — returns the discounted per-month price
const YEARLY_DISCOUNT = 0.2

function formatPrice(value: number) {
  return value.toLocaleString('en-US')
}

export default function Pricing() {
  const { t, language } = useLanguage()
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly')

  const popularIndex = 1 // Plus plan is most popular
  const currency = language === 'ar' ? 'دج' : 'DZD'

  return (
    <section id="pricing" className="py-24 bg-slate-50">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p
            className="text-[#F7941D] font-semibold tracking-wide uppercase mb-4"
            style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
          >
            {t.pricing.sectionTag}
          </p>
          <h2
            className="text-4xl md:text-5xl font-bold text-[#0054A6]"
            style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
          >
            {t.pricing.sectionTitle}
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            {t.pricing.sectionDesc}
          </p>
        </div>

        {/* Billing Toggle */}
        <div className="flex items-center justify-center gap-3 mb-12">
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-full p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`px-5 py-2 rounded-full text-sm font-semibold transition-colors ${
                billing === 'monthly' ? 'bg-[#0054A6] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
              style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
            >
              {t.pricing.monthly}
            </button>
            <button
              type="button"
              onClick={() => setBilling('yearly')}
              className={`px-5 py-2 rounded-full text-sm font-semibold transition-colors inline-flex items-center gap-2 ${
                billing === 'yearly' ? 'bg-[#0054A6] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
              style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
            >
              {t.pricing.yearly}
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  billing === 'yearly' ? 'bg-white text-[#22B14C]' : 'bg-[#22B14C]/10 text-[#22B14C]'
                }`}
              >
                {t.pricing.savePercent}
              </span>
            </button>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {t.pricing.plans.map((plan, index) => {
            const isPopular = index === popularIndex
            const monthlyValue = parseInt(plan.price.replace(/[^0-9]/g, ''), 10) || 0
            // Yearly: show the discounted per-month price, with the full yearly total below
            const yearlyMonthly = Math.round(monthlyValue * (1 - YEARLY_DISCOUNT))
            const yearlyTotal = yearlyMonthly * 12
            const displayPrice = billing === 'yearly' ? formatPrice(yearlyMonthly) : plan.price
            return (
              <Card
                key={index}
                variant={isPopular ? 'elevated' : 'bordered'}
                className={`relative ${isPopular ? 'border-2 border-[#F7941D] scale-105' : ''}`}
              >
                {isPopular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <span
                      className="bg-[#F7941D] text-white px-4 py-1 rounded-full text-sm font-semibold whitespace-nowrap"
                      style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
                    >
                      {t.pricing.mostPopular}
                    </span>
                  </div>
                )}

                <div className="text-center mb-6">
                  <span className="inline-block px-3 py-1 bg-[#22B14C]/10 text-[#22B14C] rounded-full text-xs font-bold mb-2">
                    {t.trial.trialIncluded}
                  </span>
                  <h3
                    className="text-2xl font-bold text-[#0054A6] mb-2"
                    style={{ fontFamily: 'var(--font-outfit), var(--font-cairo), sans-serif' }}
                  >
                    {plan.name}
                  </h3>
                  <p className="text-slate-600 text-sm mb-4">{plan.description}</p>
                  <div className="flex items-baseline justify-center gap-1">
                    {billing === 'yearly' && (
                      <span className="text-xl font-semibold text-slate-400 line-through me-1">
                        {plan.price}
                      </span>
                    )}
                    <span
                      className="text-4xl font-bold text-slate-900"
                      style={{ fontFamily: 'var(--font-outfit), sans-serif' }}
                    >
                      {displayPrice}
                    </span>
                    <span className="text-slate-600">
                      {currency}{plan.period}
                    </span>
                  </div>
                  {billing === 'yearly' && (
                    <p className="text-xs text-slate-500 mt-2">
                      {t.pricing.perMonthBilledYearly} · {formatPrice(yearlyTotal)} {currency}{t.pricing.yearPeriod}
                    </p>
                  )}
                </div>

                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-start gap-3">
                      <span className="text-[#22B14C] font-bold">+</span>
                      <span className="text-slate-600">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Link href="/signup" className="block">
                  <Button
                    variant={isPopular ? 'primary' : 'outline'}
                    className="w-full"
                  >
                    {t.pricing.getStarted}
                  </Button>
                </Link>
              </Card>
            )
          })}
        </div>

        <div className="max-w-3xl mx-auto mt-12 text-center">
          <Link href="/signup">
            <Button variant="primary" size="lg">
              {t.trial.startTrial}
            </Button>
          </Link>
        </div>
      </div>
    </section>
  )
}
