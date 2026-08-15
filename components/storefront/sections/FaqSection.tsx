'use client';

import { useState } from 'react';
import { useLanguage } from '@/lib/LanguageContext';
import { localText } from '@/lib/translations';

interface FaqItem {
  question: string;
  questionAr?: string;
  questionFr?: string;
  answer: string;
  answerAr?: string;
  answerFr?: string;
}

interface FaqSectionProps {
  content: {
    title?: string;
    titleAr?: string;
    backgroundColor?: string;
    textColor?: string;
    items?: FaqItem[];
  };
  primaryColor: string;
  accentColor?: string;
}

// Helper to determine if a color is light
function isLightColor(color: string): boolean {
  const hex = color.replace('#', '');
  if (hex.length !== 6) return false;
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5;
}

// Default FAQ mirroring the structure of a typical eyewear / COD store
const defaultFaq: FaqItem[] = [
  {
    question: 'Are the products high quality?',
    questionAr: 'واش المنتجات تاع نوعية مليحة؟',
    questionFr: 'Les produits sont-ils de bonne qualite ?',
    answer:
      'Yes — every piece is checked before it ships, so you receive exactly what you saw on the store.',
    answerAr: 'إيه، كل منتج نشوفوه قبل ما نصيفطوه، باش توصلك بالضبط كيما شفتها في المتجر.',
    answerFr:
      'Oui, chaque produit est verifie avant expedition pour que vous receviez exactement ce que vous avez vu.',
  },
  {
    question: 'How do I pay?',
    questionAr: 'كيفاش نخلص؟',
    questionFr: 'Comment puis-je payer ?',
    answer: 'Cash on delivery — you only pay when the order arrives at your door.',
    answerAr: 'الدفع عند الاستلام — ما تخلصش حتى توصلك الكوموند للباب.',
    answerFr: 'Paiement a la livraison — vous payez seulement a la reception de la commande.',
  },
  {
    question: 'How long does delivery take?',
    questionAr: 'شحال تاخد الليفريزون؟',
    questionFr: 'Combien de temps prend la livraison ?',
    answer: 'Usually 2 to 5 days depending on your wilaya. We deliver to all 58 wilayas.',
    answerAr: 'عادة من 2 ل 5 أيام على حساب الولاية تاعك. نوصلو ل 58 ولاية الكل.',
    answerFr: 'Generalement 2 a 5 jours selon votre wilaya. Nous livrons dans les 58 wilayas.',
  },
];

export default function FaqSection({ content, primaryColor, accentColor = '#b08d57' }: FaqSectionProps) {
  const { language } = useLanguage();
  const isRTL = language === 'ar';
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const items = content.items?.length ? content.items : defaultFaq;

  const pick = (en?: string, ar?: string, fr?: string) => {
    if (language === 'ar') return ar || en || '';
    if (language === 'fr') return fr || en || '';
    return en || '';
  };

  const title =
    pick(content.title, content.titleAr) ||
    localText(language, { ar: 'الأسئلة الشائعة', en: 'Frequently Asked Questions', fr: 'Questions frequentes' });

  const bgColor = content.backgroundColor || primaryColor;
  const isLightBg = isLightColor(bgColor);
  const textColor = content.textColor || (isLightBg ? '#1a1a1a' : '#f5f5dc');
  const textMuted = isLightBg ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.65)';
  const borderColor = isLightBg ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.12)';

  return (
    <section
      id="faq"
      className="relative py-24 lg:py-32"
      style={{ backgroundColor: bgColor }}
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <div className="relative max-w-3xl mx-auto px-6 lg:px-8">
        {/* Heading */}
        <div className="text-center mb-14">
          <p className="text-xs tracking-[0.4em] uppercase mb-4" style={{ color: accentColor }}>
            {localText(language, { ar: 'مساعدة', en: 'Help', fr: 'Aide' })}
          </p>
          <h2
            className="text-3xl md:text-4xl lg:text-5xl font-light"
            style={{ color: textColor, fontFamily: 'var(--font-display, serif)' }}
          >
            {title}
          </h2>
          <div
            className="h-px mx-auto mt-8"
            style={{ width: '60px', background: `linear-gradient(to right, transparent, ${accentColor}, transparent)` }}
          />
        </div>

        {/* Accordion */}
        <div className="divide-y" style={{ borderColor }}>
          {items.map((item, index) => {
            const isOpen = openIndex === index;
            const q = pick(item.question, item.questionAr, item.questionFr);
            const a = pick(item.answer, item.answerAr, item.answerFr);

            return (
              <div key={index} style={{ borderColor }} className="border-t first:border-t-0">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="w-full flex items-center justify-between gap-4 py-6 text-start"
                  aria-expanded={isOpen}
                >
                  <span
                    className="text-base md:text-lg font-medium"
                    style={{ color: textColor, fontFamily: 'var(--font-body, sans-serif)' }}
                  >
                    {q}
                  </span>
                  <span
                    className="flex-shrink-0 w-6 h-6 flex items-center justify-center transition-transform duration-300"
                    style={{ color: accentColor, transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)' }}
                    aria-hidden
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M8 1v14M1 8h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </span>
                </button>
                <div
                  className="overflow-hidden transition-all duration-300 ease-in-out"
                  style={{ maxHeight: isOpen ? '320px' : '0px', opacity: isOpen ? 1 : 0 }}
                >
                  <p
                    className="pb-6 text-sm md:text-base leading-relaxed"
                    style={{ color: textMuted, fontFamily: 'var(--font-body, sans-serif)' }}
                  >
                    {a}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
