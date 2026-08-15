import { StorefrontSection } from '@/components/storefront/sections';

// ATELIER — premium clothing template (quiet-luxury editorial)
// Monochrome white/charcoal, serif headings, portrait product cards.
// Flow: announcement -> hero -> "The Edit" best sellers -> all products -> trust.

export const atelierTemplate: StorefrontSection[] = [
  {
    id: 'announcement-1',
    type: 'announcement',
    order: 0,
    enabled: true,
    content: {
      title: 'Complimentary delivery · Cash on delivery across Algeria',
      titleAr: 'توصيل لكامل الولايات · الدفع عند الاستلام',
      backgroundColor: '#111111',
      textColor: '#ffffff',
    },
  },
  {
    id: 'hero-1',
    type: 'hero',
    order: 1,
    enabled: true,
    content: {
      title: 'Quiet luxury,\neveryday',
      titleAr: 'أناقة هادئة\nكل يوم',
      subtitle: 'A considered edit of timeless pieces — selected to last.',
      subtitleAr: 'تشكيلة مدروسة من قطع خالدة — مختارة باش تدوم.',
      ctaText: 'Shop the edit',
      ctaTextAr: 'تسوق التشكيلة',
      ctaLink: '#products',
      backgroundColor: '#ffffff',
      textColor: '#1b1a17',
    },
  },
  {
    id: 'featured-1',
    type: 'featured',
    order: 2,
    enabled: true,
    content: {
      title: 'The Edit',
      titleAr: 'المختارة',
      productCount: 4,
      backgroundColor: '#ffffff',
      textColor: '#1b1a17',
    },
  },
  {
    id: 'grid-1',
    type: 'grid',
    order: 3,
    enabled: true,
    content: {
      title: 'All pieces',
      titleAr: 'كل القطع',
      productsPerRow: 4,
      showFilters: false,
      backgroundColor: '#ffffff',
      textColor: '#1b1a17',
    },
  },
  {
    id: 'features-1',
    type: 'features',
    order: 4,
    enabled: true,
    content: {
      title: 'Made simple',
      titleAr: 'بكل بساطة',
      backgroundColor: '#f6f5f2',
      textColor: '#1b1a17',
      items: [
        { title: 'Delivery', titleAr: 'التوصيل', description: 'To all 58 wilayas', descriptionAr: 'لكامل 58 ولاية' },
        { title: 'COD', titleAr: 'الدفع', description: 'Pay on delivery', descriptionAr: 'عند الاستلام' },
        { title: 'Returns', titleAr: 'الإرجاع', description: 'Easy exchange', descriptionAr: 'تبديل ساهل' },
      ],
    },
  },
];

// White body, charcoal text, muted taupe accent, near-black footer.
export const atelierColors = {
  primary: '#1b1a17',
  accent: '#a39e94',
  background: '#ffffff',
  text: '#1b1a17',
  headerBg: '#ffffff',
  footerBg: '#111111',
};

// Editorial serif display over a clean geometric sans.
export const atelierFonts = {
  display: 'Bodoni Moda',
  body: 'Jost',
  arabic: 'Cairo',
};

export const atelierFooter = {
  showPoweredBy: true,
  customText: undefined,
  links: [],
};
