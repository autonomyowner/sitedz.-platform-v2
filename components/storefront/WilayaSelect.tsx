'use client';

import { wilayas } from '@/lib/wilayas';
import { useLanguage } from '@/lib/LanguageContext';
import { localText } from '@/lib/translations';
import { isLightColor } from '@/lib/colors';

// Native <option> popups ignore alpha/translucent backgrounds and fall back to
// a white system background, so the themed light/cream textColor becomes
// unreadable (white-on-white). Force an opaque, contrasting pair for options.
function getOptionColors(bg: string, text: string) {
  const solidBg = bg.startsWith('#') ? bg : (isLightColor(text) ? '#1a1a1a' : '#ffffff');
  const optBg = isLightColor(solidBg) ? '#ffffff' : '#1a1a1a';
  const optText = isLightColor(optBg) ? '#1a1a1a' : '#f5f5f5';
  return { optBg, optText };
}

interface WilayaSelectProps {
  value: string;
  onChange: (value: string) => void;
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
}

export default function WilayaSelect({
  value,
  onChange,
  backgroundColor = '#ffffff',
  borderColor = 'rgba(0,0,0,0.15)',
  textColor = '#1a1a1a',
}: WilayaSelectProps) {
  const { language } = useLanguage();
  const isRTL = language === 'ar';
  const { optBg, optText } = getOptionColors(backgroundColor, textColor);

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-4 py-3 text-sm transition-colors focus:outline-none appearance-none cursor-pointer"
      style={{
        backgroundColor,
        border: `1px solid ${borderColor}`,
        color: textColor,
        backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='${textColor.replace('#', '%23')}' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
        backgroundPosition: 'right 0.75rem center',
        backgroundRepeat: 'no-repeat',
        backgroundSize: '1.5em 1.5em',
        paddingRight: '2.5rem',
      }}
      required
    >
      <option value="" style={{ backgroundColor: optBg, color: optText }}>
        {localText(language, { ar: 'اختر الولاية', en: 'Select wilaya', fr: 'Choisir la wilaya' })}
      </option>
      {wilayas.map((wilaya) => (
        <option
          key={wilaya.code}
          value={wilaya.name}
          style={{ backgroundColor: optBg, color: optText }}
        >
          {wilaya.code} - {wilaya.name} ({wilaya.nameAr})
        </option>
      ))}
    </select>
  );
}
