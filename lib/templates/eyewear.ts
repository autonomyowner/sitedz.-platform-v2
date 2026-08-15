import { StorefrontSection } from '@/components/storefront/sections';

// Eyewear / Boutique template
// Clean neutral light layout: announcement -> hero -> best sellers -> all products
// -> about -> FAQ. Inspired by the classic eyewear-boutique storefront flow.

export const eyewearTemplate: StorefrontSection[] = [
  {
    id: 'announcement-1',
    type: 'announcement',
    order: 0,
    enabled: true,
    content: {
      title: 'Fast delivery to all 58 wilayas · Cash on delivery',
      titleAr: 'توصيل سريع ل 58 ولاية · الدفع عند الاستلام',
      backgroundColor: '#ff5c00',
      textColor: '#ffffff',
    },
  },
  {
    id: 'hero-1',
    type: 'hero',
    order: 1,
    enabled: true,
    content: {
      title: 'See the world clearly',
      titleAr: 'شوف الدنيا بوضوح',
      subtitle: 'Quality, comfort and elegance in every pair',
      subtitleAr: 'نوعية، راحة وأناقة في كل قطعة',
      ctaText: 'Shop the collection',
      ctaTextAr: 'تسوق المجموعة',
      ctaLink: '#products',
      backgroundColor: '#ffffff',
      textColor: '#111111',
    },
  },
  {
    id: 'featured-1',
    type: 'featured',
    order: 2,
    enabled: true,
    content: {
      title: 'Best Sellers',
      titleAr: 'الأكثر مبيعا',
      productCount: 4,
      backgroundColor: '#ffffff',
      textColor: '#111111',
    },
  },
  {
    id: 'grid-1',
    type: 'grid',
    order: 3,
    enabled: true,
    content: {
      title: 'All Products',
      titleAr: 'جميع المنتجات',
      productsPerRow: 4,
      showFilters: false,
      backgroundColor: '#ffffff',
      textColor: '#1a1a1a',
    },
  },
  {
    id: 'about-1',
    type: 'about',
    order: 4,
    enabled: true,
    content: {
      title: 'About us',
      titleAr: 'عن المتجر',
      subtitle:
        'We bring you quality, comfort and elegance — carefully selected pieces delivered fast across Algeria, with cash on delivery.',
      subtitleAr:
        'نجيبولكم النوعية، الراحة والأناقة — قطع مختارة بعناية، توصيل سريع في كامل الجزائر، مع الدفع عند الاستلام.',
      backgroundColor: '#f7f7f7',
      textColor: '#111111',
    },
  },
  {
    id: 'faq-1',
    type: 'faq',
    order: 5,
    enabled: true,
    content: {
      title: 'Frequently asked questions',
      titleAr: 'الأسئلة الشائعة',
      backgroundColor: '#ffffff',
      textColor: '#1a1a1a',
      // items omitted -> FaqSection renders its trilingual default FAQ
    },
  },
];

// Color presets for Eyewear template — white body, black text, vivid orange accent.
// Orange (#ff5c00) is used for the announcement bar + footer with white text.
export const eyewearColors = {
  primary: '#121212',
  accent: '#ff5c00',
  background: '#ffffff',
  text: '#121212',
  headerBg: '#ffffff',
  footerBg: '#ff5c00',
};

// Bold condensed display headings (Anton) over a readable body sans.
export const eyewearFonts = {
  display: 'Anton',
  body: 'Inter',
  arabic: 'Cairo',
};

// Default footer configuration
export const eyewearFooter = {
  showPoweredBy: true,
  customText: undefined,
  links: [],
};
