import { StorefrontSection } from '@/components/storefront/sections';

// GAZA — premium clothes template (activated sellers only)
// Monochrome fashion look inspired by the GAZU reference: giant boutique-name
// typography hero, dark category tiles, dark "new season" strip, trust bar, grid.

export const gazaTemplate: StorefrontSection[] = [
  {
    id: 'announcement-1',
    type: 'announcement',
    order: 0,
    enabled: true,
    content: {
      title: 'Delivery to all 58 wilayas · Cash on delivery',
      titleAr: 'توصيل لكل الولايات · الدفع عند الاستلام',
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
      layout: 'typographic',
      subtitle: 'Fashion that moves with you.',
      subtitleAr: 'موضة تمشي معاك.',
      ctaText: 'Shop now',
      ctaTextAr: 'تسوق درك',
      ctaLink: '#products',
      backgroundColor: '#e8e6e1',
      textColor: '#111111',
    },
  },
  {
    id: 'categoryShowcase-1',
    type: 'categoryShowcase',
    order: 2,
    enabled: true,
    content: {
      backgroundColor: '#111111',
      textColor: '#ffffff',
      productsPerRow: 3,
    },
  },
  {
    id: 'featured-1',
    type: 'featured',
    order: 3,
    enabled: true,
    content: {
      title: 'New Season',
      titleAr: 'جديد الموسم',
      productCount: 4,
      backgroundColor: '#111111',
      textColor: '#ffffff',
    },
  },
  {
    id: 'features-1',
    type: 'features',
    order: 4,
    enabled: true,
    content: {
      backgroundColor: '#f4f2ee',
      textColor: '#111111',
      items: [
        { title: 'Fast delivery', titleAr: 'توصيل سريع', description: 'To all 58 wilayas', descriptionAr: 'لكامل 58 ولاية' },
        { title: 'Easy returns', titleAr: 'إرجاع ساهل', description: 'Simple exchange', descriptionAr: 'تبديل بلا صداع' },
        { title: 'Quality assured', titleAr: 'جودة مضمونة', description: 'Checked pieces', descriptionAr: 'قطع مختارة وحدة بوحدة' },
        { title: 'COD', titleAr: 'الدفع عند الاستلام', description: 'Pay on delivery', descriptionAr: 'تخلص كي توصلك' },
      ],
    },
  },
  {
    id: 'grid-1',
    type: 'grid',
    order: 5,
    enabled: true,
    content: {
      title: 'The full collection',
      titleAr: 'الكولكسيون كاملة',
      productsPerRow: 4,
      showFilters: false,
      backgroundColor: '#ffffff',
      textColor: '#111111',
    },
  },
];

// Strict monochrome: near-black on warm gray / white.
export const gazaColors = {
  primary: '#111111',
  accent: '#111111',
  background: '#ffffff',
  text: '#111111',
  headerBg: '#e8e6e1',
  footerBg: '#111111',
};

// Heavy geometric sans for the giant hero type.
export const gazaFonts = {
  display: 'Archivo',
  body: 'Jost',
  arabic: 'Cairo',
};

export const gazaFooter = {
  showPoweredBy: true,
  customText: undefined,
  links: [],
};
