'use client';

import { Doc } from '@/convex/_generated/dataModel';
import { StorefrontGridProduct } from '@/lib/storefront-types';
import { CardStyle } from '@/lib/templates';
import HeroSection from './HeroSection';
import TypographicHero from './TypographicHero';
import AnnouncementBar from './AnnouncementBar';
import FeaturedProducts from './FeaturedProducts';
import FeaturesBanner from './FeaturesBanner';
import FeaturedCollection from './FeaturedCollection';
import NewsletterSection from './NewsletterSection';
import AboutSection from './AboutSection';
import FaqSection from './FaqSection';
import CategoryNav from '../CategoryNav';
import CategoryShowcaseSection from './CategoryShowcaseSection';
import ProductGrid from '../ProductGrid';

// Section type definition
export interface StorefrontSection {
  id: string;
  type: string;
  order: number;
  enabled: boolean;
  content: {
    title?: string;
    titleAr?: string;
    subtitle?: string;
    subtitleAr?: string;
    imageKey?: string;
    backgroundColor?: string;
    textColor?: string;
    overlayEnabled?: boolean;
    overlayOpacity?: number;
    ctaText?: string;
    ctaTextAr?: string;
    ctaLink?: string;
    items?: unknown[];
    productsPerRow?: number;
    productCount?: number;
    showFilters?: boolean;
    layout?: string;
  };
}

interface SectionRendererProps {
  section: StorefrontSection;
  products: StorefrontGridProduct[];
  categories: Doc<'categories'>[];
  primaryColor: string;
  accentColor: string;
  backgroundColor?: string;
  textColor?: string;
  fonts?: {
    display: string;
    body: string;
    arabic: string;
  };
  selectedCategory?: string | null;
  onSelectCategory?: (categoryId: string | null) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  cardStyle?: CardStyle;
  /** Store name — rendered as giant display type by the typographic hero. */
  boutiqueName?: string;
}

export default function SectionRenderer({
  section,
  products,
  categories,
  primaryColor,
  accentColor,
  backgroundColor = '#0a0a0a',
  textColor = '#f5f5dc',
  fonts,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  cardStyle = 'portrait',
  boutiqueName = '',
}: SectionRendererProps) {
  if (!section.enabled) return null;

  switch (section.type) {
    case 'hero':
      if (section.content.layout === 'typographic') {
        return (
          <TypographicHero
            content={section.content}
            boutiqueName={boutiqueName}
            fonts={fonts}
          />
        );
      }
      return (
        <HeroSection
          content={section.content}
          primaryColor={primaryColor}
          accentColor={accentColor}
          fonts={fonts}
        />
      );

    case 'announcement':
      return (
        <AnnouncementBar
          content={section.content}
          primaryColor={primaryColor}
        />
      );

    case 'featured':
      return (
        <FeaturedProducts
          content={section.content}
          products={products}
          accentColor={accentColor}
          backgroundColor={backgroundColor}
          textColor={textColor}
          cardStyle={cardStyle}
        />
      );

    case 'features':
      return (
        <FeaturesBanner
          content={section.content as { items?: { title: string; titleAr?: string; description: string; descriptionAr?: string }[] } & typeof section.content}
          primaryColor={primaryColor}
          accentColor={accentColor}
        />
      );

    case 'collection':
      return (
        <FeaturedCollection
          content={section.content as { items?: { title: string; titleAr?: string; imageKey?: string; link: string }[] } & typeof section.content}
          primaryColor={primaryColor}
          accentColor={accentColor}
        />
      );

    case 'newsletter':
      return (
        <NewsletterSection
          content={section.content}
          primaryColor={primaryColor}
          accentColor={accentColor}
        />
      );

    case 'about':
      return (
        <AboutSection
          content={section.content}
          primaryColor={primaryColor}
          accentColor={accentColor}
        />
      );

    case 'faq':
      return (
        <FaqSection
          content={section.content as { items?: { question: string; questionAr?: string; questionFr?: string; answer: string; answerAr?: string; answerFr?: string }[] } & typeof section.content}
          primaryColor={primaryColor}
          accentColor={accentColor}
        />
      );

    case 'categories':
      if (categories.length === 0) return null;
      return (
        <div className="max-w-7xl mx-auto px-4 pt-8">
          <CategoryNav
            categories={categories}
            selectedCategory={selectedCategory as Doc<'categories'>['_id'] | null}
            onSelectCategory={(id) => onSelectCategory?.(id)}
            primaryColor={primaryColor}
            accentColor={accentColor}
            backgroundColor={backgroundColor}
            textColor={textColor}
          />
        </div>
      );

    case 'categoryShowcase':
      if (categories.length === 0) return null;
      return (
        <CategoryShowcaseSection
          content={section.content}
          categories={categories}
          primaryColor={primaryColor}
          accentColor={accentColor}
        />
      );

    case 'grid':
      return (
        <ProductGrid
          products={products}
          accentColor={accentColor}
          backgroundColor={section.content.backgroundColor || backgroundColor}
          textColor={section.content.textColor || textColor}
          productsPerRow={section.content.productsPerRow || 4}
          title={section.content.title}
          titleAr={section.content.titleAr}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          cardStyle={cardStyle}
        />
      );

    default:
      return null;
  }
}
