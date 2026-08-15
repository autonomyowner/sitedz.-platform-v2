'use client';

import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { useLanguage } from '@/lib/LanguageContext';
import type { LegalDoc } from '@/lib/legal/content';

const UPDATED_LABEL = { ar: 'آخر تحديث', en: 'Last updated', fr: 'Dernière mise à jour' } as const;
const LOCALE = { ar: 'ar-DZ', en: 'en-GB', fr: 'fr-FR' } as const;

export default function LegalRenderer({ doc }: { doc: LegalDoc }) {
  const { language } = useLanguage();
  const isRTL = language === 'ar';
  const updatedDisplay = new Date(doc.updated).toLocaleDateString(LOCALE[language]);

  return (
    <main dir={isRTL ? 'rtl' : 'ltr'}>
      <Navbar />

      <article className="max-w-3xl mx-auto px-6 pt-32 pb-16">
        <h1 className="text-3xl md:text-4xl font-bold text-[#0054A6] leading-tight mb-2">
          {doc.title[language]}
        </h1>
        <p className="text-slate-500 text-sm mb-10">
          {UPDATED_LABEL[language]}: {updatedDisplay}
        </p>

        <div className="space-y-8">
          {doc.sections.map((section, i) => (
            <section key={i}>
              {section.heading && (
                <h2 className="text-xl font-bold text-slate-900 mb-3">{section.heading[language]}</h2>
              )}
              {section.paragraphs?.[language]?.map((p, j) => (
                <p key={j} className="text-lg text-slate-700 leading-relaxed mb-3">
                  {p}
                </p>
              ))}
              {section.list && (
                <ul className={`space-y-2 text-lg text-slate-700 leading-relaxed list-disc ${isRTL ? 'pr-6' : 'pl-6'}`}>
                  {section.list[language].map((item, j) => (
                    <li key={j}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </article>

      <Footer />
    </main>
  );
}
