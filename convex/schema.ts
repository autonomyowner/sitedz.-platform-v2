import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  sellers: defineTable({
    // clerkId kept as optional for backwards compatibility during migration
    clerkId: v.optional(v.string()),
    email: v.string(),
    name: v.string(),
    phone: v.optional(v.string()),
    businessAddress: v.optional(v.object({
      street: v.string(),
      wilaya: v.string(),
      postalCode: v.string(),
    })),
    plan: v.union(v.literal("basic"), v.literal("plus"), v.literal("gros")),
    isActivated: v.optional(v.boolean()),
    activatedAt: v.optional(v.number()),
    trialEndsAt: v.optional(v.number()),
    expoPushToken: v.optional(v.string()),
    emailNotifications: v.optional(v.boolean()),
    deliverySettings: v.optional(v.object({
      provider: v.union(
        v.literal("yalidine"),
        v.literal("guepex"),
        v.literal("zr_express"),
        v.literal("procolis"),
        v.literal("maystro"),
        v.literal("ecotrack"),
        v.literal("noest")
      ),
      apiToken: v.string(),
      apiId: v.optional(v.string()),    // Yalidine/Guepex apiId, Noest user GUID
      apiKey: v.optional(v.string()),   // Procolis/ZR Express use key + token
      baseUrl: v.optional(v.string()),  // Ecotrack: delivery company platform URL
      originWilayaCode: v.string(),
      isEnabled: v.boolean(),
      defaultWeight: v.optional(v.number()),
    })),
    referralCode: v.optional(v.string()),
    referredBy: v.optional(v.id("sellers")),
    referralEarnings: v.optional(v.number()),
    referralCount: v.optional(v.number()),
    confirmationSettings: v.optional(v.object({
      enabled: v.boolean(),
      whatsappTemplate: v.optional(v.string()),
    })),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_referralCode", ["referralCode"]),

  products: defineTable({
    sellerId: v.id("sellers"),
    name: v.string(),
    sku: v.string(),
    stock: v.number(),
    price: v.number(),
    status: v.union(v.literal("active"), v.literal("low_stock"), v.literal("out_of_stock")),
    description: v.optional(v.string()),
    // Storefront fields - using R2 keys (strings)
    imageKeys: v.optional(v.array(v.string())),
    categoryId: v.optional(v.id("categories")),
    showOnStorefront: v.optional(v.boolean()),
    salePrice: v.optional(v.number()),
    // Wholesale ("gros") minimum order quantity. Absent/undefined = no minimum.
    minOrderQuantity: v.optional(v.number()),
    sizes: v.optional(v.array(v.string())),
    // Per-size stock quantities (optional). When set, `stock` is always the sum
    // of these entries and is recomputed server-side on every write.
    sizeStock: v.optional(v.array(v.object({ size: v.string(), stock: v.number() }))),
    colors: v.optional(v.array(v.string())),
    sortOrder: v.optional(v.number()),
    // Denormalized review aggregates (kept in sync on review approve/reject/delete)
    ratingAvg: v.optional(v.number()),   // average of approved reviews (1 decimal)
    ratingCount: v.optional(v.number()), // count of approved reviews
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_seller", ["sellerId"])
    .index("by_category", ["categoryId"])
    .index("by_seller_storefront", ["sellerId", "showOnStorefront"]),

  orders: defineTable({
    sellerId: v.id("sellers"),
    productId: v.id("products"),
    orderNumber: v.string(),
    customerName: v.string(),
    customerPhone: v.optional(v.string()),
    wilaya: v.string(),
    commune: v.optional(v.string()),
    deliveryType: v.optional(v.union(v.literal("office"), v.literal("home"))),
    deliveryAddress: v.optional(v.string()),
    productName: v.string(),
    quantity: v.number(),
    selectedSize: v.optional(v.string()),
    selectedColor: v.optional(v.string()),
    amount: v.number(),
    status: v.union(
      v.literal("pending"),
      v.literal("processing"),
      v.literal("shipped"),
      v.literal("delivered"),
      v.literal("cancelled")
    ),
    // Storefront fields
    source: v.optional(v.union(v.literal("dashboard"), v.literal("storefront"), v.literal("landing_page"))),
    storefrontId: v.optional(v.id("storefronts")),
    fulfillmentStatus: v.optional(v.union(
      v.literal("pending_submission"),
      v.literal("submitted_to_sitedz"),
      v.literal("accepted"),
      v.literal("rejected")
    )),
    deliveryFee: v.optional(v.number()),
    // Generic delivery fields (all providers)
    deliveryProvider: v.optional(v.string()),
    deliveryTracking: v.optional(v.string()),
    deliveryProviderStatus: v.optional(v.string()),
    deliverySubmittedAt: v.optional(v.number()),
    // Why the last submission failed, shown to the seller next to the retry button
    deliveryError: v.optional(v.string()),
    // Legacy Yalidine fields (kept for backward compat with existing data)
    yalidineTracking: v.optional(v.string()),
    yalidineStatus: v.optional(v.string()),
    yalidineSubmittedAt: v.optional(v.number()),
    // COD Operations Suite — fake-order shield + confirmation workflow
    riskScore: v.optional(v.number()),          // 0–100
    riskFlags: v.optional(v.array(v.string())), // see lib/risk-score.ts
    confirmationStatus: v.optional(v.union(
      v.literal("unconfirmed"),
      v.literal("confirmed"),
      v.literal("no_answer"),
      v.literal("callback"),
      v.literal("cancelled_by_customer"),
      v.literal("blocked")
    )),
    confirmationAttempts: v.optional(v.number()),
    lastConfirmationAt: v.optional(v.number()),
    callbackAt: v.optional(v.number()),
    confirmationNotes: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_seller", ["sellerId"])
    .index("by_seller_status", ["sellerId", "status"])
    .index("by_storefront", ["storefrontId"])
    .index("by_yalidine_tracking", ["yalidineTracking"])
    .index("by_delivery_tracking", ["deliveryTracking"])
    .index("by_seller_confirmation", ["sellerId", "confirmationStatus"])
    .index("by_seller_phone", ["sellerId", "customerPhone"]),

  // Manual per-wilaya delivery pricing. A row exists only once the seller
  // customizes a wilaya; missing row = fall back to the carrier API fee.
  deliveryPricing: defineTable({
    sellerId: v.id("sellers"),
    wilayaCode: v.string(),              // zero-padded "01".."58"
    homePrice: v.optional(v.number()),   // DZD, integer; undefined = not set
    officePrice: v.optional(v.number()), // DZD, integer; undefined = not set
    isEnabled: v.boolean(),              // false = wilaya doesn't accept orders
    updatedAt: v.number(),
  })
    .index("by_seller", ["sellerId"])
    .index("by_seller_wilaya", ["sellerId", "wilayaCode"]),

  // COD shield: per-seller blocked phones
  blacklist: defineTable({
    sellerId: v.id("sellers"),
    phone: v.string(),            // normalized 0XXXXXXXXX
    reason: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_seller_phone", ["sellerId", "phone"])
    .index("by_seller", ["sellerId"])
    .index("by_phone", ["phone"]),

  // COD shield: platform-wide per-phone aggregates (never exposed raw to sellers)
  phoneIntel: defineTable({
    phone: v.string(),
    totalOrders: v.number(),
    confirmedCount: v.number(),
    cancelledCount: v.number(),
    noAnswerCount: v.number(),
    blacklistedByCount: v.number(),
    lastOrderAt: v.number(),
    updatedAt: v.number(),
  }).index("by_phone", ["phone"]),

  storefronts: defineTable({
    sellerId: v.id("sellers"),
    slug: v.string(),
    boutiqueName: v.string(),
    logoKey: v.optional(v.string()),  // R2 key for logo
    description: v.optional(v.string()),
    theme: v.object({
      primaryColor: v.string(),
      accentColor: v.string(),
    }),
    socialLinks: v.optional(v.object({
      instagram: v.optional(v.string()),
      facebook: v.optional(v.string()),
      tiktok: v.optional(v.string()),
    })),
    settings: v.object({
      autoFulfillment: v.boolean(),
      showOutOfStock: v.boolean(),
      reviewsEnabled: v.optional(v.boolean()), // show product reviews on storefront (default off)
      whatsappNumber: v.optional(v.string()), // seller WhatsApp number; "" or undefined = no contact button
    }),
    // Tracking & Analytics
    metaPixelId: v.optional(v.string()), // legacy single pixel (kept for backward compat)
    metaPixelIds: v.optional(v.array(v.string())), // multiple Meta Pixels per store
    googleAnalyticsId: v.optional(v.string()), // GA4 Measurement ID, e.g. "G-XXXXXXXXXX"
    googleSiteVerification: v.optional(v.string()), // google-site-verification token (HTML tag method)

    // ============ TEMPLATE SYSTEM ============
    templateId: v.optional(v.string()), // "shopify", "minimal", "bold"

    // Extended colors
    colors: v.optional(v.object({
      primary: v.string(),
      accent: v.string(),
      background: v.string(),
      text: v.string(),
      headerBg: v.string(),
      footerBg: v.string(),
      footerText: v.optional(v.string()), // overrides auto-derived footer text color
    })),

    // Sections array
    sections: v.optional(v.array(v.object({
      id: v.string(),
      type: v.string(), // "hero", "announcement", "featured", "categories", "grid", "features", "collection", "newsletter", "about"
      order: v.number(),
      enabled: v.boolean(),
      content: v.object({
        title: v.optional(v.string()),
        titleAr: v.optional(v.string()),
        subtitle: v.optional(v.string()),
        subtitleAr: v.optional(v.string()),
        imageKey: v.optional(v.string()),
        backgroundColor: v.optional(v.string()),
        textColor: v.optional(v.string()),
        ctaText: v.optional(v.string()),
        ctaTextAr: v.optional(v.string()),
        ctaLink: v.optional(v.string()),
        items: v.optional(v.array(v.any())), // For features, collections
        productsPerRow: v.optional(v.number()),
        productCount: v.optional(v.number()),
        showFilters: v.optional(v.boolean()),
        layout: v.optional(v.string()), // "grid" | "scroll"
        overlayEnabled: v.optional(v.boolean()), // hero: darken bg image
        overlayOpacity: v.optional(v.number()),  // hero: overlay darkness 0-100
      }),
    }))),

    // AI-generated fonts
    fonts: v.optional(v.object({
      display: v.string(),  // Font for headings
      body: v.string(),     // Font for body text
      arabic: v.string(),   // Font for Arabic text
    })),

    // AI aesthetic direction
    aestheticDirection: v.optional(v.string()),

    // Footer customization
    footer: v.optional(v.object({
      showPoweredBy: v.boolean(),
      customText: v.optional(v.string()),
      customTextAr: v.optional(v.string()),
      links: v.optional(v.array(v.object({
        label: v.string(),
        labelAr: v.optional(v.string()),
        url: v.string(),
      }))),
    })),

    customDomain: v.optional(v.string()),  // "mystore.com"

    isPublished: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_seller", ["sellerId"])
    .index("by_slug", ["slug"])
    .index("by_customDomain", ["customDomain"]),

  // ============ CUSTOM DOMAINS ============

  customDomains: defineTable({
    storefrontId: v.id("storefronts"),
    sellerId: v.id("sellers"),
    hostname: v.string(),               // "mystore.com"
    cloudflareHostnameId: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),              // Waiting for DNS
      v.literal("pending_validation"),   // DNS found, SSL being issued
      v.literal("active"),               // Live
      v.literal("failed"),
      v.literal("deleted")
    ),
    validationErrors: v.optional(v.array(v.string())),
    sslStatus: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_hostname", ["hostname"])
    .index("by_storefront", ["storefrontId"])
    .index("by_seller", ["sellerId"]),

  categories: defineTable({
    sellerId: v.id("sellers"),
    name: v.string(),
    nameAr: v.string(),
    sortOrder: v.number(),
    createdAt: v.number(),
    // Hierarchy (2 levels max — top-level categories have no parentId)
    parentId: v.optional(v.id("categories")),
    // URL-friendly identifier, unique per seller
    slug: v.optional(v.string()),
    // Past slugs for 301 redirects (capped at 5 most recent)
    slugHistory: v.optional(v.array(v.string())),
    // R2 image key for tile/banner
    imageKey: v.optional(v.string()),
    // Optional descriptions shown on the dedicated category page
    descriptionAr: v.optional(v.string()),
    descriptionEn: v.optional(v.string()),
  })
    .index("by_seller", ["sellerId"])
    .index("by_seller_parent", ["sellerId", "parentId"])
    .index("by_seller_slug", ["sellerId", "slug"]),

  // Support Chat System
  chats: defineTable({
    recipientId: v.optional(v.string()), // clerkId if logged in, null for anonymous
    recipientName: v.optional(v.string()), // name provided or from seller
    recipientEmail: v.optional(v.string()),
    sessionId: v.string(), // unique session ID for anonymous users
    status: v.union(v.literal("open"), v.literal("closed")),
    lastMessageAt: v.number(),
    createdAt: v.number(),
  })
    .index("by_session", ["sessionId"])
    .index("by_status", ["status"])
    .index("by_recipient", ["recipientId"]),

  chatMessages: defineTable({
    chatId: v.id("chats"),
    sender: v.union(v.literal("user"), v.literal("admin"), v.literal("ai")),
    content: v.string(),
    createdAt: v.number(),
  })
    .index("by_chat", ["chatId"]),

  // ============ AI CHATBOT SYSTEM ============

  // Bot configuration per storefront
  chatbots: defineTable({
    storefrontId: v.id("storefronts"),
    sellerId: v.id("sellers"),
    name: v.string(),
    greeting: v.string(),
    personality: v.union(
      v.literal("friendly"),
      v.literal("professional"),
      v.literal("casual")
    ),
    isEnabled: v.boolean(),
    // Sales closer settings
    salesSettings: v.optional(v.object({
      intensity: v.union(v.literal("gentle"), v.literal("balanced"), v.literal("aggressive")),
      autoFollowUp: v.boolean(),
      followUpDelayMinutes: v.optional(v.number()),
      maxDiscountPercent: v.optional(v.number()),
    })),
    // WhatsApp integration
    whatsappEnabled: v.optional(v.boolean()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_storefront", ["storefrontId"])
    .index("by_seller", ["sellerId"]),

  // Trained knowledge base
  chatbotKnowledge: defineTable({
    chatbotId: v.id("chatbots"),
    category: v.string(), // "shipping", "returns", "products", "payment", "general"
    question: v.string(),
    answer: v.string(),
    keywords: v.array(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_chatbot", ["chatbotId"])
    .index("by_category", ["chatbotId", "category"]),

  // Customer conversations with AI bot
  chatbotConversations: defineTable({
    chatbotId: v.id("chatbots"),
    storefrontId: v.id("storefronts"),
    sessionId: v.string(),
    customerName: v.optional(v.string()),
    customerPhone: v.optional(v.string()),
    status: v.union(
      v.literal("active"),
      v.literal("handoff"),
      v.literal("closed")
    ),
    // Channel tracking (web = storefront widget, whatsapp = WhatsApp)
    channel: v.optional(v.union(v.literal("web"), v.literal("whatsapp"))),
    whatsappJid: v.optional(v.string()),
    lastMessageAt: v.number(),
    // Learning engine: marks when conversation was analyzed
    analyzedAt: v.optional(v.number()),
    context: v.optional(v.object({
      currentProductId: v.optional(v.id("products")),
      cartItems: v.optional(v.array(v.string())),
      wilaya: v.optional(v.string()),
      // Order-taking fields
      orderState: v.optional(v.union(
        v.literal("idle"),
        v.literal("selecting"),
        v.literal("collecting_info"),
        v.literal("confirming"),
        v.literal("completed"),
        v.literal("cancelled")
      )),
      orderItems: v.optional(v.array(v.object({
        productId: v.string(),
        productName: v.string(),
        quantity: v.number(),
        unitPrice: v.number(),
        selectedSize: v.optional(v.string()),
        selectedColor: v.optional(v.string()),
      }))),
      customerName: v.optional(v.string()),
      customerPhone: v.optional(v.string()),
      deliveryAddress: v.optional(v.string()),
      deliveryType: v.optional(v.union(v.literal("office"), v.literal("home"))),
      commune: v.optional(v.string()),
      deliveryFee: v.optional(v.number()),
      placedOrderIds: v.optional(v.array(v.string())),
      placedOrderNumber: v.optional(v.string()),
    })),
    createdAt: v.number(),
  })
    .index("by_chatbot", ["chatbotId"])
    .index("by_storefront", ["storefrontId"])
    .index("by_session", ["sessionId"])
    .index("by_status", ["chatbotId", "status"]),

  // ============ TELEGRAM BOT INTEGRATION ============

  telegramLinks: defineTable({
    sellerId: v.id("sellers"),
    telegramUserId: v.string(),
    telegramUsername: v.optional(v.string()),
    verificationCode: v.optional(v.string()),
    codeExpiresAt: v.optional(v.number()),
    status: v.union(v.literal("pending"), v.literal("linked"), v.literal("unlinked")),
    linkedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_seller", ["sellerId"])
    .index("by_telegram_user", ["telegramUserId"])
    .index("by_verification_code", ["verificationCode"]),

  telegramSessions: defineTable({
    telegramUserId: v.string(),
    sellerId: v.id("sellers"),
    command: v.string(),
    step: v.number(),
    data: v.object({
      name: v.optional(v.string()),
      price: v.optional(v.number()),
      stock: v.optional(v.number()),
      description: v.optional(v.string()),
      imageKeys: v.optional(v.array(v.string())),
      productId: v.optional(v.string()),
    }),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_telegram_user", ["telegramUserId"]),

  // Accumulates photos of a Telegram album (media group) before a debounced
  // finalize creates ONE product with the full image gallery.
  telegramAlbumDrafts: defineTable({
    mediaGroupId: v.string(),
    telegramUserId: v.string(),
    sellerId: v.id("sellers"),
    chatId: v.number(),
    imageKeys: v.array(v.string()),
    caption: v.optional(v.string()),
    lang: v.string(), // "ar" | "en" — bot reply language
    createdAt: v.number(),
  })
    .index("by_media_group", ["mediaGroupId"]),

  // ============ AI LANDING PAGES ============

  landingPages: defineTable({
    sellerId: v.id("sellers"),
    storefrontId: v.id("storefronts"),
    productId: v.id("products"),
    pageId: v.string(), // nanoid 8-char for URL: /slug/lp/abc12345
    content: v.object({
      headline: v.string(),
      subheadline: v.string(),
      featureBullets: v.array(v.object({
        title: v.string(),
        description: v.string(),
      })),
      ctaText: v.string(),
      urgencyText: v.optional(v.string()),
      productDescription: v.string(),
      socialProof: v.optional(v.string()),
      // v3 fields (testimonial kept for backward compat with existing data)
      testimonial: v.optional(v.object({
        text: v.string(),
        author: v.string(),
        location: v.string(),
      })),
      guaranteeText: v.optional(v.string()),
      secondaryCta: v.optional(v.string()),
      scarcityText: v.optional(v.string()),
      microCopy: v.optional(v.object({
        delivery: v.string(),
        payment: v.string(),
        returns: v.string(),
      })),
      deliveryTo58: v.optional(v.boolean()),
      freeDelivery: v.optional(v.boolean()),
      returnsAccepted: v.optional(v.boolean()),
    }),
    design: v.object({
      primaryColor: v.string(),
      accentColor: v.string(),
      backgroundColor: v.string(),
      textColor: v.string(),
      gradientFrom: v.optional(v.string()),
      gradientTo: v.optional(v.string()),
      contrastValidated: v.optional(v.boolean()),
      isDarkTheme: v.optional(v.boolean()),
    }),
    enhancedImageKeys: v.optional(v.array(v.string())),
    sceneImageKeys: v.optional(v.array(v.string())),
    templateVersion: v.optional(v.number()),
    templateType: v.optional(v.string()),
    isPublished: v.boolean(),
    status: v.union(
      v.literal("generating"),
      v.literal("draft"),
      v.literal("published"),
      v.literal("archived")
    ),
    viewCount: v.optional(v.number()),
    orderCount: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_seller", ["sellerId"])
    .index("by_pageId", ["pageId"])
    .index("by_product", ["productId"]),

  // ============ VOICE STUDIO ============

  voiceClips: defineTable({
    sellerId: v.id("sellers"),
    title: v.string(),
    transcript: v.string(),
    audioKey: v.string(),        // R2 key e.g. "audio/1234-abc.mp3"
    language: v.string(),         // "ar" | "en" | "fr"
    voiceId: v.string(),          // Cartesia voice UUID
    voiceName: v.optional(v.string()),
    durationMs: v.optional(v.number()),
    speed: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_seller", ["sellerId"])
    .index("by_seller_created", ["sellerId", "createdAt"]),

  // ============ IMAGE STUDIO ============

  marketingImages: defineTable({
    sellerId: v.id("sellers"),
    productId: v.id("products"),
    style: v.optional(v.string()),  // "professional" | "lifestyle" | "promo" | "social"
    format: v.string(),            // "story" | "square" | "landscape"
    imageKey: v.string(),          // R2 key for the generated image
    prompt: v.optional(v.string()),
    // Legacy fields (from old marketing images)
    templateId: v.optional(v.string()),
    headline: v.optional(v.string()),
    subheadline: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_seller", ["sellerId"])
    .index("by_product", ["productId"]),

  // ============ REFERRAL PROGRAM ============

  referrals: defineTable({
    referrerId: v.id("sellers"),
    referredSellerId: v.id("sellers"),
    status: v.union(v.literal("pending"), v.literal("activated"), v.literal("paid")),
    referrerReward: v.number(),
    referredDiscount: v.number(),
    createdAt: v.number(),
    activatedAt: v.optional(v.number()),
    paidAt: v.optional(v.number()),
  })
    .index("by_referrer", ["referrerId"])
    .index("by_referred", ["referredSellerId"]),

  // ============ CHATBOT LEARNING ENGINE ============

  // Auto-learned knowledge from successful conversations
  chatbotLearnedKnowledge: defineTable({
    chatbotId: v.id("chatbots"),
    question: v.string(),
    answer: v.string(),
    keywords: v.array(v.string()),
    category: v.string(),
    source: v.union(v.literal("auto-learned"), v.literal("seller-approved")),
    sourceConversationId: v.optional(v.id("chatbotConversations")),
    confidence: v.number(),
    status: v.union(v.literal("pending"), v.literal("approved"), v.literal("dismissed")),
    createdAt: v.number(),
  })
    .index("by_chatbot", ["chatbotId"])
    .index("by_status", ["chatbotId", "status"]),

  // Customer profiles for returning customer recognition
  chatbotCustomerProfiles: defineTable({
    chatbotId: v.id("chatbots"),
    identifier: v.string(),       // phone number or sessionId
    channel: v.string(),           // "web" | "whatsapp"
    name: v.optional(v.string()),
    wilaya: v.optional(v.string()),
    orderHistory: v.array(v.object({
      orderId: v.id("orders"),
      productName: v.string(),
      date: v.number(),
    })),
    interests: v.array(v.string()),
    lastInteraction: v.number(),
    createdAt: v.number(),
  })
    .index("by_chatbot", ["chatbotId"])
    .index("by_lookup", ["chatbotId", "identifier"]),

  // ============ WHATSAPP INTEGRATION ============

  whatsappSessions: defineTable({
    sellerId: v.id("sellers"),
    phoneNumber: v.optional(v.string()),
    status: v.union(
      v.literal("connected"),
      v.literal("disconnected"),
      v.literal("qr_pending")
    ),
    connectedAt: v.optional(v.number()),
    lastSeenAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_seller", ["sellerId"]),

  // Messages in chatbot conversations
  chatbotMessages: defineTable({
    conversationId: v.id("chatbotConversations"),
    sender: v.union(
      v.literal("customer"),
      v.literal("bot"),
      v.literal("seller")
    ),
    content: v.string(),
    metadata: v.optional(v.object({
      type: v.optional(v.union(
        v.literal("text"),
        v.literal("product"),
        v.literal("order"),
        v.literal("order_summary"),
        v.literal("order_confirmed")
      )),
      productId: v.optional(v.id("products")),
      orderId: v.optional(v.id("orders")),
      orderData: v.optional(v.object({
        items: v.optional(v.array(v.object({
          productName: v.string(),
          quantity: v.number(),
          unitPrice: v.number(),
          selectedSize: v.optional(v.string()),
          selectedColor: v.optional(v.string()),
        }))),
        subtotal: v.optional(v.number()),
        deliveryFee: v.optional(v.number()),
        total: v.optional(v.number()),
        customerName: v.optional(v.string()),
        wilaya: v.optional(v.string()),
        orderNumber: v.optional(v.string()),
        orderId: v.optional(v.string()),
      })),
    })),
    createdAt: v.number(),
  })
    .index("by_conversation", ["conversationId"]),

  // ============ PRODUCT REVIEWS ============
  // Star-rated reviews left by storefront customers. Approve-first moderation:
  // only "approved" reviews are shown publicly. `phone` is collected privately
  // to verify a real purchase (sets isVerifiedPurchase) and is NEVER returned
  // in public queries.
  productReviews: defineTable({
    productId: v.id("products"),
    storefrontId: v.id("storefronts"),
    sellerId: v.id("sellers"),
    customerName: v.string(),        // shown publicly
    rating: v.number(),              // 1–5
    comment: v.string(),
    phone: v.optional(v.string()),   // private — verification only
    isVerifiedPurchase: v.boolean(),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("rejected")
    ),
    sessionId: v.optional(v.string()), // anonymous session, for rate-limiting
    createdAt: v.number(),
  })
    .index("by_product_status", ["productId", "status"])
    .index("by_seller_status", ["sellerId", "status"]),
});
