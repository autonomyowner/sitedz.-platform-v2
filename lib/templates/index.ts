import { StorefrontSection } from '@/components/storefront/sections';
import { classicTemplate, classicColors, classicFooter } from './classic';
import { shopifyTemplate, shopifyColors, shopifyFooter } from './shopify';
import { minimalTemplate, minimalColors, minimalFooter } from './minimal';
import { eyewearTemplate, eyewearColors, eyewearFooter, eyewearFonts } from './eyewear';
import { atelierTemplate, atelierColors, atelierFooter, atelierFonts } from './atelier';
import { maxonTemplate, maxonColors, maxonFooter, maxonFonts } from './maxon';
import { linenTemplate, linenColors, linenFooter, linenFonts } from './linen';
import { gazaTemplate, gazaColors, gazaFooter, gazaFonts } from './gaza';
import {
  elegantDarkTemplate,
  oceanBreezeTemplate,
  roseGoldTemplate,
  forestTemplate,
  sunsetTemplate,
  slateProTemplate,
  sitedzTemplate,
} from './themes';

export interface TemplateConfig {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  sections: StorefrontSection[];
  colors: {
    primary: string;
    accent: string;
    background: string;
    text: string;
    headerBg: string;
    footerBg: string;
    footerText?: string;
  };
  footer: {
    showPoweredBy: boolean;
    customText?: string;
    links: { label: string; labelAr?: string; url: string }[];
  };
  // Optional font set applied when the template is selected
  fonts?: {
    display: string;
    body: string;
    arabic: string;
  };
  // Marks the curated premium templates shown as preview cards in the editor.
  premium?: boolean;
  // Requires seller.isActivated (paid) — trial sellers see it locked.
  paidOnly?: boolean;
}

// Per-template visual variants derived from the template id. Keeps the existing
// templates on the default look while letting the premium clothing templates
// change product-card shape and the announcement bar treatment, without any
// schema change (the style is computed from templateId at render time).
export type CardStyle = 'portrait' | 'square' | 'rounded';

export interface TemplateStyle {
  cardStyle: CardStyle;
  marquee: boolean;
}

const templateStyles: Record<string, TemplateStyle> = {
  atelier: { cardStyle: 'portrait', marquee: false },
  maxon: { cardStyle: 'square', marquee: true },
  linen: { cardStyle: 'rounded', marquee: false },
  gaza: { cardStyle: 'portrait', marquee: false },
};

export const getTemplateStyle = (id?: string): TemplateStyle =>
  templateStyles[id ?? ''] ?? { cardStyle: 'portrait', marquee: false };

export const templates: Record<string, TemplateConfig> = {
  classic: {
    id: 'classic',
    name: 'Classic',
    nameAr: 'كلاسيكي',
    description: 'Original dark elegant look with cream text and orange accents',
    descriptionAr: 'التصميم الأصلي الداكن الأنيق مع نص كريمي ولمسات برتقالية',
    sections: classicTemplate,
    colors: classicColors,
    footer: classicFooter,
  },
  shopify: {
    id: 'shopify',
    name: 'Standard',
    nameAr: 'قياسي',
    description: 'Full-featured layout with hero, features, and product grid',
    descriptionAr: 'تصميم كامل مع صورة رئيسية ومميزات وشبكة منتجات',
    sections: shopifyTemplate,
    colors: shopifyColors,
    footer: shopifyFooter,
  },
  minimal: {
    id: 'minimal',
    name: 'Minimal',
    nameAr: 'بسيط',
    description: 'Clean and simple layout with just products',
    descriptionAr: 'تصميم نظيف وبسيط مع المنتجات فقط',
    sections: minimalTemplate,
    colors: minimalColors,
    footer: minimalFooter,
  },
  eyewear: {
    id: 'eyewear',
    name: 'Eyewear',
    nameAr: 'نظارات',
    description: 'Clean neutral boutique layout — hero, best sellers, about, and FAQ',
    descriptionAr: 'تصميم بوتيك نظيف وأنيق — صورة رئيسية، الأكثر مبيعا، عن المتجر، والأسئلة الشائعة',
    sections: eyewearTemplate,
    colors: eyewearColors,
    footer: eyewearFooter,
    fonts: eyewearFonts,
  },
  atelier: {
    id: 'atelier',
    name: 'Atelier',
    nameAr: 'أتولييه',
    description: 'Quiet-luxury editorial — monochrome, serif headings, portrait cards',
    descriptionAr: 'أناقة هادئة — أبيض وأسود، عناوين كلاسيكية، صور طولية',
    sections: atelierTemplate,
    colors: atelierColors,
    footer: atelierFooter,
    fonts: atelierFonts,
    premium: true,
  },
  maxon: {
    id: 'maxon',
    name: 'Maxon',
    nameAr: 'ماكسون',
    description: 'Bold streetwear — black + acid yellow, square cards, scrolling banner',
    descriptionAr: 'ستريت وير جريء — أسود وأصفر، صور مربعة، شريط متحرك',
    sections: maxonTemplate,
    colors: maxonColors,
    footer: maxonFooter,
    fonts: maxonFonts,
    premium: true,
  },
  linen: {
    id: 'linen',
    name: 'Linen',
    nameAr: 'لينين',
    description: 'Soft boutique — warm cream & clay, serif, rounded cards, category pills',
    descriptionAr: 'بوتيك ناعم — كريمي ودافئ، عناوين كلاسيكية، صور مدوّرة',
    sections: linenTemplate,
    colors: linenColors,
    footer: linenFooter,
    fonts: linenFonts,
    premium: true,
  },
  gaza: {
    id: 'gaza',
    name: 'Gaza',
    nameAr: 'غزة',
    description: 'Monochrome fashion statement — giant typography hero, dark category tiles',
    descriptionAr: 'موضة أبيض وأسود — اسم البوتيك بخط عملاق، وفئات على خلفية داكنة',
    sections: gazaTemplate,
    colors: gazaColors,
    footer: gazaFooter,
    fonts: gazaFonts,
    premium: true,
    paidOnly: true,
  },
  'elegant-dark': elegantDarkTemplate,
  'ocean-breeze': oceanBreezeTemplate,
  'rose-gold': roseGoldTemplate,
  forest: forestTemplate,
  sunset: sunsetTemplate,
  'slate-pro': slateProTemplate,
  sitedz: sitedzTemplate,
};

export const getTemplate = (templateId: string): TemplateConfig => {
  return templates[templateId] || templates.shopify;
};

export const getDefaultSections = (): StorefrontSection[] => {
  return shopifyTemplate;
};

// Section type labels for the editor
export const sectionTypeLabels: Record<string, { en: string; ar: string }> = {
  hero: { en: 'Hero Banner', ar: 'صورة رئيسية' },
  announcement: { en: 'Announcement Bar', ar: 'شريط إعلانات' },
  featured: { en: 'Featured Products', ar: 'منتجات مميزة' },
  categories: { en: 'Categories', ar: 'الأقسام' },
  categoryShowcase: { en: 'Category Showcase (Image Tiles)', ar: 'عرض الفئات (بالصور)' },
  grid: { en: 'Product Grid', ar: 'شبكة المنتجات' },
  features: { en: 'Features Banner', ar: 'شريط المميزات' },
  collection: { en: 'Featured Collection', ar: 'مجموعة مميزة' },
  newsletter: { en: 'Newsletter', ar: 'النشرة البريدية' },
  about: { en: 'About Section', ar: 'قسم عن المتجر' },
  faq: { en: 'FAQ', ar: 'الأسئلة الشائعة' },
};

// Available section types that can be added
export const availableSectionTypes = [
  'hero',
  'announcement',
  'featured',
  'categories',
  'categoryShowcase',
  'grid',
  'features',
  'collection',
  'newsletter',
  'about',
  'faq',
];
