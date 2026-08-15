'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/lib/LanguageContext';
import { localText } from '@/lib/translations';
import PreviewIframe from './PreviewIframe';

type PreviewDevice = 'mobile' | 'desktop';

const FRAME_WIDTHS: Record<PreviewDevice, number> = {
  mobile: 375,
  desktop: 1280,
};

/**
 * Desktop preview shell: device-width toggle + CSS scale-to-fit.
 * The preview renders inside a same-origin iframe (PreviewIframe) so media
 * queries resolve against the frame width — the 375px device preview gets
 * real mobile styles instead of squeezed desktop typography.
 */
export default function PreviewFrame({ children }: { children: ReactNode }) {
  const { language } = useLanguage();
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const paneRef = useRef<HTMLDivElement>(null);
  const [paneSize, setPaneSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const pane = paneRef.current;
    if (!pane) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setPaneSize({ width: entry.contentRect.width, height: entry.contentRect.height });
      }
    });
    observer.observe(pane);
    return () => observer.disconnect();
  }, []);

  const frameWidth = FRAME_WIDTHS[device];
  const scale = paneSize.width > 0 ? Math.min(1, (paneSize.width - 24) / frameWidth) : 1;
  const frameHeight = paneSize.height > 12 ? paneSize.height - 12 : 0;

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 flex-shrink-0">
        <span className="text-xs font-medium text-slate-500">
          {localText(language, { ar: 'معاينة مباشرة', en: 'Live Preview', fr: 'Aperçu en direct' })}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-400 tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5">
            <button
              onClick={() => setDevice('mobile')}
              title={localText(language, { ar: 'هاتف', en: 'Mobile', fr: 'Mobile' })}
              className={`px-2.5 py-1.5 rounded-md transition-colors ${
                device === 'mobile' ? 'bg-white text-[#0054A6] shadow-sm' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </button>
            <button
              onClick={() => setDevice('desktop')}
              title={localText(language, { ar: 'حاسوب', en: 'Desktop', fr: 'Ordinateur' })}
              className={`px-2.5 py-1.5 rounded-md transition-colors ${
                device === 'desktop' ? 'bg-white text-[#0054A6] shadow-sm' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Scaled frame */}
      <div ref={paneRef} className="flex-1 min-h-0 overflow-hidden flex justify-center pt-3 px-3">
        {frameHeight > 0 && (
          // relative + absolute left:0 so the overflowing inner box anchors
          // left in RTL too (RTL block layout would otherwise anchor it right,
          // breaking the top-left transform origin)
          <div className="relative" style={{ width: frameWidth * scale, height: frameHeight }}>
            <PreviewIframe
              dir={language === 'ar' ? 'rtl' : 'ltr'}
              className="absolute top-0 bg-white shadow-xl rounded-lg border-0"
              style={{
                left: 0,
                width: frameWidth,
                height: frameHeight / scale,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
            >
              {children}
            </PreviewIframe>
          </div>
        )}
      </div>
    </div>
  );
}
