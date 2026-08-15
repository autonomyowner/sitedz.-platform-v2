import { StorefrontSection } from '@/components/storefront/sections';

// LINEN — premium clothing template (soft boutique / slow fashion)
// Warm cream / clay palette, serif italics, rounded taller product cards.
// Flow: announcement -> hero -> category pills -> "Loved by you" -> grid -> trust.

export const linenTemplate: StorefrontSection[] = [
  {
    id: 'announcement-1',
    type: 'announcement',
    order: 0,
    enabled: true,
    content: {
      title: 'Slow fashion · Delivery to all wilayas · Cash on delivery',
      titleAr: 'موضة هادئة · توصيل لكامل الولايات · الدفع عند الاستلام',
      backgroundColor: '#b08968',
      textColor: '#ffffff',
    },
  },
  {
    id: 'hero-1',
    type: 'hero',
    order: 1,
    enabled: true,
    content: {
      title: 'Soft, slow,\nbeautiful',
      titleAr: 'ناعمة، هادئة،\nشابة',
      subtitle: 'Gentle pieces in natural tones, made to be loved every day.',
      subtitleAr: 'قطع ناعمة بألوان طبيعية، دايرين باش تحبّوها كل يوم.',
      ctaText: 'Discover the collection',
      ctaTextAr: 'اكتشف المجموعة',
      ctaLink: '#products',
      backgroundColor: '#f7f2ea',
      textColor: '#3a342b',
    },
  },
  {
    id: 'categories-1',
    type: 'categories',
    order: 2,
    enabled: true,
    content: {
      layout: 'scroll',
    },
  },
  {
    id: 'featured-1',
    type: 'featured',
    order: 3,
    enabled: true,
    content: {
      title: 'Loved by you',
      titleAr: 'اللي حبّيتوها',
      productCount: 4,
      backgroundColor: '#f7f2ea',
      textColor: '#3a342b',
    },
  },
  {
    id: 'grid-1',
    type: 'grid',
    order: 4,
    enabled: true,
    content: {
      title: 'The collection',
      titleAr: 'المجموعة',
      productsPerRow: 4,
      showFilters: false,
      backgroundColor: '#f7f2ea',
      textColor: '#3a342b',
    },
  },
  {
    id: 'features-1',
    type: 'features',
    order: 5,
    enabled: true,
    content: {
      title: 'With care',
      titleAr: 'بكل عناية',
      backgroundColor: '#efe7da',
      textColor: '#3a342b',
      items: [
        { title: 'Delivery', titleAr: 'التوصيل', description: 'To all 58 wilayas', descriptionAr: 'لكامل 58 ولاية' },
        { title: 'COD', titleAr: 'الدفع', description: 'Pay on delivery', descriptionAr: 'عند الاستلام' },
        { title: 'Returns', titleAr: 'الإرجاع', description: 'Easy exchange', descriptionAr: 'تبديل ساهل' },
      ],
    },
  },
];

// Warm cream body, dark-brown text, clay accent, chocolate footer.
export const linenColors = {
  primary: '#3a342b',
  accent: '#b08968',
  background: '#f7f2ea',
  text: '#3a342b',
  headerBg: '#f7f2ea',
  footerBg: '#2e2820',
};

// Gentle serif (Newsreader) over a friendly geometric sans.
export const linenFonts = {
  display: 'Newsreader',
  body: 'Outfit',
  arabic: 'Cairo',
};

export const linenFooter = {
  showPoweredBy: true,
  customText: undefined,
  links: [],
};
