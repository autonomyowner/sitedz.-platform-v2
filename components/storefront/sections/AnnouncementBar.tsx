'use client';

import { useLanguage } from '@/lib/LanguageContext';

interface AnnouncementBarProps {
  content: {
    title?: string;
    titleAr?: string;
    backgroundColor?: string;
    textColor?: string;
  };
  primaryColor: string;
  /** Premium MAXON template: render as a continuously scrolling marquee. */
  marquee?: boolean;
}

export default function AnnouncementBar({ content, primaryColor, marquee = false }: AnnouncementBarProps) {
  const { language } = useLanguage();
  const isRTL = language === 'ar';

  const text = isRTL ? (content.titleAr || content.title) : content.title;

  if (!text) return null;

  const bg = content.backgroundColor || primaryColor;
  const fg = content.textColor || '#ffffff';

  if (marquee) {
    // Repeat the text so the scrolling track always fills the viewport width.
    const segment = `${text}   •   `;
    return (
      <div
        className="w-full overflow-hidden py-2.5 text-sm font-semibold tracking-wide"
        style={{ backgroundColor: bg, color: fg }}
        dir="ltr"
      >
        <style>{`
          @keyframes sitedz-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        `}</style>
        <div
          className="flex w-max whitespace-nowrap"
          style={{ animation: 'sitedz-marquee 22s linear infinite' }}
        >
          {/* Two identical halves: the -50% loop is seamless. */}
          <span className="px-2">{segment.repeat(8)}</span>
          <span className="px-2" aria-hidden="true">{segment.repeat(8)}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-full py-2.5 px-4 text-center text-sm font-medium"
      style={{ backgroundColor: bg, color: fg }}
    >
      {text}
    </div>
  );
}
