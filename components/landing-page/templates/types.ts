import { Id } from '@/convex/_generated/dataModel'
import { Language } from '@/lib/translations'

// Shared props every landing-page template component receives from
// LandingPageRenderer. Mirrors LandingPageRendererProps so any template can be
// dropped into the dispatcher. Optional content fields (featureBullets,
// testimonial, …) are frequently empty in the manual create flow, so templates
// must degrade gracefully when they are missing.

export interface TemplateContent {
  headline: string
  subheadline: string
  featureBullets: Array<{ title: string; description: string }>
  ctaText: string
  urgencyText?: string
  productDescription: string
  socialProof?: string
  guaranteeText?: string
  secondaryCta?: string
  scarcityText?: string
  testimonial?: { text: string; author: string; location: string }
  microCopy?: { delivery: string; payment: string; returns: string }
  deliveryTo58?: boolean
  freeDelivery?: boolean
  returnsAccepted?: boolean
}

export interface TemplateDesign {
  primaryColor: string
  accentColor: string
  backgroundColor: string
  textColor: string
  gradientFrom?: string
  gradientTo?: string
  contrastValidated?: boolean
  isDarkTheme?: boolean
}

export interface TemplateProduct {
  _id: Id<'products'>
  name: string
  price: number
  salePrice?: number
  imageKeys: string[]
  sizes: string[]
  sizeStock?: { size: string; stock: number }[]
  colors: string[]
  stock: number
  status: string
}

export interface TemplateStorefront {
  _id: Id<'storefronts'>
  slug: string
  boutiqueName: string
  sellerId: Id<'sellers'>
  metaPixelId?: string
  metaPixelIds?: string[]
  googleAnalyticsId?: string
  logoKey?: string
  theme?: { primaryColor: string; accentColor: string }
  colors?: {
    primary: string
    accent: string
    background: string
    text: string
    headerBg: string
    footerBg: string
  }
}

export interface TemplateProps {
  page: {
    pageId: string
    content: TemplateContent
    design: TemplateDesign
    templateVersion?: number
    templateType?: string
    enhancedImageKeys?: string[]
    sceneImageKeys?: string[]
  }
  product: TemplateProduct
  storefront: TemplateStorefront
  language: Language
  isRTL: boolean
}
