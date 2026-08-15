import { StorefrontSection } from '@/components/storefront/sections';

// MAXON — premium clothing template (bold streetwear / drop culture)
// Near-black with acid-yellow accent, condensed display, square product cards.
// The announcement bar renders as a scrolling marquee (driven by templateId).
// Flow: announcement (marquee) -> hero -> "Just dropped" grid -> trust.

export const maxonTemplate: StorefrontSection[] = [
  {
    id: 'announcement-1',
    type: 'announcement',
    order: 0,
    enabled: true,
    content: {
      title: 'NEW DROP LIVE · FREE DELIVERY · CASH ON DELIVERY · LIMITED STOCK',
      titleAr: 'دروب جديد · توصيل لكامل الولايات · الدفع عند الاستلام · ستوك محدود',
      backgroundColor: '#d7ff2e',
      textColor: '#0a0a0a',
    },
  },
  {
    id: 'hero-1',
    type: 'hero',
    order: 1,
    enabled: true,
    content: {
      title: 'Just\ndropped',
      titleAr: 'دروب\nجديد',
      subtitle: 'Bold fits for the streets. Cop before it sells out.',
      subtitleAr: 'لبسة تبان فالستريت. اشري قبل ما يكمل الستوك.',
      ctaText: 'Shop the drop',
      ctaTextAr: 'تسوق الدروب',
      ctaLink: '#products',
      backgroundColor: '#0a0a0a',
      textColor: '#ffffff',
    },
  },
  {
    id: 'grid-1',
    type: 'grid',
    order: 2,
    enabled: true,
    content: {
      title: 'The drop',
      titleAr: 'الدروب',
      productsPerRow: 4,
      showFilters: false,
      backgroundColor: '#0a0a0a',
      textColor: '#ffffff',
    },
  },
  {
    id: 'features-1',
    type: 'features',
    order: 3,
    enabled: true,
    content: {
      title: 'Why MAXON',
      titleAr: 'علاش MAXON',
      backgroundColor: '#0a0a0a',
      textColor: '#ffffff',
      items: [
        { title: '24H', titleAr: '24 ساعة', description: 'Fast delivery', descriptionAr: 'توصيل سريع' },
        { title: 'COD', titleAr: 'الدفع', description: 'Pay on delivery', descriptionAr: 'عند الاستلام' },
        { title: '58', titleAr: '58', description: 'Wilayas', descriptionAr: 'ولاية' },
        { title: '100%', titleAr: '100%', description: 'Authentic', descriptionAr: 'أصلي' },
      ],
    },
  },
];

// Near-black body, white text, acid-yellow accent.
export const maxonColors = {
  primary: '#0a0a0a',
  accent: '#d7ff2e',
  background: '#0a0a0a',
  text: '#ffffff',
  headerBg: '#0a0a0a',
  footerBg: '#0a0a0a',
};

// Condensed poster display (Anton) over a heavy grotesque body.
export const maxonFonts = {
  display: 'Anton',
  body: 'Archivo',
  arabic: 'Cairo',
};

export const maxonFooter = {
  showPoweredBy: true,
  customText: undefined,
  links: [],
};
