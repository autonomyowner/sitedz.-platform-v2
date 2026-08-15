import { query, mutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";
import { normalizeDzPhone } from "../lib/phone-dz";
import { toYalidineId } from "../lib/yalidine-wilaya-map";
import { computeRiskScore, type RiskResult } from "../lib/risk-score";
import { decrementSizeStock, type SizeStockEntry } from "../lib/size-stock";
import { bumpIntel } from "./confirmations";

export const getStorefrontProducts = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const storefront = await ctx.db
      .query("storefronts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug.toLowerCase()))
      .first();

    if (!storefront || !storefront.isPublished) {
      return null;
    }

    const products = await ctx.db
      .query("products")
      .withIndex("by_seller_storefront", (q) =>
        q.eq("sellerId", storefront.sellerId).eq("showOnStorefront", true)
      )
      .take(200);

    // Filter out-of-stock products if setting is off
    const filteredProducts = storefront.settings.showOutOfStock
      ? products
      : products.filter((p) => p.status !== "out_of_stock");

    // Sort by sortOrder
    filteredProducts.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

    // Get categories
    const categories = await ctx.db
      .query("categories")
      .withIndex("by_seller", (q) => q.eq("sellerId", storefront.sellerId))
      .collect();

    return {
      products: filteredProducts,
      categories: categories.sort((a, b) => a.sortOrder - b.sortOrder),
    };
  },
});

export const getPublicProduct = query({
  args: {
    slug: v.string(),
    productId: v.id("products"),
  },
  handler: async (ctx, args) => {
    // Get storefront by slug
    const storefront = await ctx.db
      .query("storefronts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug.toLowerCase()))
      .first();

    if (!storefront || !storefront.isPublished) {
      return null;
    }

    // Get product
    const product = await ctx.db.get(args.productId);
    if (!product || product.sellerId !== storefront.sellerId || !product.showOnStorefront) {
      return null;
    }

    // Get category if exists
    let category = null;
    if (product.categoryId) {
      category = await ctx.db.get(product.categoryId);
    }

    // Get related products (same category or same seller, excluding current)
    let relatedProducts = await ctx.db
      .query("products")
      .withIndex("by_seller_storefront", (q) =>
        q.eq("sellerId", storefront.sellerId).eq("showOnStorefront", true)
      )
      .filter((q) => q.neq(q.field("_id"), args.productId))
      .take(4);

    // Prioritize same category
    if (product.categoryId) {
      const sameCategory = relatedProducts.filter(p => p.categoryId === product.categoryId);
      const otherCategory = relatedProducts.filter(p => p.categoryId !== product.categoryId);
      relatedProducts = [...sameCategory, ...otherCategory].slice(0, 4);
    }

    return {
      product,
      category,
      relatedProducts,
      storefront,
    };
  },
});

export const createPublicOrder = mutation({
  args: {
    storefrontSlug: v.string(),
    items: v.array(v.object({
      productId: v.id("products"),
      quantity: v.number(),
      selectedSize: v.optional(v.string()),
      selectedColor: v.optional(v.string()),
    })),
    customerName: v.string(),
    customerPhone: v.string(),
    wilaya: v.string(),
    commune: v.optional(v.string()),
    deliveryType: v.optional(v.union(v.literal("office"), v.literal("home"))),
    deliveryAddress: v.string(),
    deliveryFee: v.optional(v.number()),
    source: v.optional(v.union(v.literal("storefront"), v.literal("landing_page"))),
  },
  handler: async (ctx, args) => {
    // Validate inputs
    if (!args.customerName.trim()) throw new Error("Customer name is required");
    if (!args.customerPhone.trim()) throw new Error("Customer phone is required");
    const normalizedPhone = normalizeDzPhone(args.customerPhone);
    if (!normalizedPhone) throw new Error("INVALID_PHONE");
    if (!args.wilaya.trim()) throw new Error("Wilaya is required");
    if (!args.deliveryAddress.trim()) throw new Error("Delivery address is required");
    if (args.items.length === 0) throw new Error("Order must have at least one item");
    for (const item of args.items) {
      if (item.quantity < 1) throw new Error("Quantity must be at least 1");
    }
    if (args.deliveryFee !== undefined && args.deliveryFee < 0) throw new Error("Delivery fee cannot be negative");

    const storefront = await ctx.db
      .query("storefronts")
      .withIndex("by_slug", (q) => q.eq("slug", args.storefrontSlug.toLowerCase()))
      .first();

    if (!storefront || !storefront.isPublished) {
      throw new Error("Storefront not found");
    }

    // Disabled-wilaya backstop: the checkout UI blocks this earlier via the
    // fee API's `wilayaDisabled` flag; the form maps this code to a message.
    const wilayaId = toYalidineId(args.wilaya);
    if (wilayaId) {
      const pricingRow = await ctx.db
        .query("deliveryPricing")
        .withIndex("by_seller_wilaya", (q) =>
          q.eq("sellerId", storefront.sellerId).eq("wilayaCode", String(wilayaId).padStart(2, "0"))
        )
        .first();
      if (pricingRow && !pricingRow.isEnabled) {
        throw new Error("WILAYA_DISABLED");
      }
    }

    // --- Fake-order shield (fails open: an error here must never break checkout) ---
    let risk: RiskResult = { score: 0, flags: [], blocked: false };
    let confirmationEnabled = true;
    try {
      const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
      const [blacklistEntry, intel, samePhoneOrders] = await Promise.all([
        ctx.db
          .query("blacklist")
          .withIndex("by_seller_phone", (q) =>
            q.eq("sellerId", storefront.sellerId).eq("phone", normalizedPhone)
          )
          .first(),
        ctx.db
          .query("phoneIntel")
          .withIndex("by_phone", (q) => q.eq("phone", normalizedPhone))
          .first(),
        ctx.db
          .query("orders")
          .withIndex("by_seller_phone", (q) =>
            q.eq("sellerId", storefront.sellerId).eq("customerPhone", normalizedPhone)
          )
          .order("desc").take(100),
      ]);
      risk = computeRiskScore({
        isBlacklistedBySeller: !!blacklistEntry,
        recentSameSellerOrders24h: samePhoneOrders.filter((o) => o.createdAt > dayAgo).length,
        pendingSameSellerOrders: samePhoneOrders.filter(
          (o) => o.confirmationStatus === "unconfirmed" || o.confirmationStatus === "callback"
        ).length,
        intel,
      });
      const seller = await ctx.db.get(storefront.sellerId);
      confirmationEnabled = seller?.confirmationSettings?.enabled !== false;
    } catch (e) {
      console.error("risk scoring failed (failing open)", e);
    }

    const now = Date.now();
    const orderIds: Id<"orders">[] = [];
    const productNames: string[] = [];
    let firstOrderNumber = "";
    let totalQuantity = 0;

    for (const item of args.items) {
      const product = await ctx.db.get(item.productId);
      if (!product || product.sellerId !== storefront.sellerId) {
        throw new Error(`Product not found: ${item.productId}`);
      }

      if (!product.showOnStorefront) {
        throw new Error(`Product not available: ${product.name}`);
      }

      if (product.stock < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name}`);
      }

      // Wholesale minimum order quantity (backstop — UI enforces it too)
      if (product.minOrderQuantity !== undefined && item.quantity < product.minOrderQuantity) {
        throw new Error(`Minimum order for ${product.name} is ${product.minOrderQuantity}`);
      }

      // Per-size stock: validate and compute the decremented entries up front
      let sizeDecrement: { entries: SizeStockEntry[]; total: number } | undefined;
      if (product.sizeStock !== undefined) {
        if (!item.selectedSize) {
          throw new Error(`Please select a size for ${product.name}`);
        }
        const result = decrementSizeStock(product.sizeStock, item.selectedSize, item.quantity);
        if (!result.ok) {
          throw new Error(`Insufficient stock for ${product.name} (size ${item.selectedSize})`);
        }
        sizeDecrement = result;
      }

      // Calculate price (use sale price if available)
      const unitPrice = product.salePrice ?? product.price;
      const orderNumber = `ORD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 5).toUpperCase()}`;

      const orderId = await ctx.db.insert("orders", {
        sellerId: storefront.sellerId,
        productId: item.productId,
        orderNumber,
        customerName: args.customerName,
        customerPhone: normalizedPhone,
        wilaya: args.wilaya,
        commune: args.commune,
        deliveryType: args.deliveryType,
        deliveryAddress: args.deliveryAddress,
        productName: product.name,
        quantity: item.quantity,
        selectedSize: item.selectedSize,
        selectedColor: item.selectedColor,
        amount: unitPrice * item.quantity,
        deliveryFee: args.deliveryFee,
        status: "pending",
        source: args.source || "storefront",
        storefrontId: storefront._id,
        fulfillmentStatus: storefront.settings.autoFulfillment
          ? "submitted_to_sitedz"
          : "pending_submission",
        riskScore: risk.score,
        riskFlags: risk.flags,
        confirmationStatus: risk.blocked
          ? ("blocked" as const)
          : confirmationEnabled
            ? ("unconfirmed" as const)
            : undefined,
        createdAt: now,
        updatedAt: now,
      });

      orderIds.push(orderId);
      productNames.push(product.name);
      totalQuantity += item.quantity;
      if (!firstOrderNumber) firstOrderNumber = orderNumber;

      // Update product stock (skip for blocked orders)
      if (!risk.blocked) {
        const newStock = sizeDecrement ? sizeDecrement.total : product.stock - item.quantity;
        let newStatus: "active" | "low_stock" | "out_of_stock" = "active";
        if (newStock === 0) {
          newStatus = "out_of_stock";
        } else if (newStock <= 10) {
          newStatus = "low_stock";
        }

        await ctx.db.patch(item.productId, {
          stock: newStock,
          ...(sizeDecrement ? { sizeStock: sizeDecrement.entries } : {}),
          status: newStatus,
          updatedAt: now,
        });
      }
    }

    // Send notifications (skip for blocked orders)
    if (!risk.blocked) {
      let notificationAmount = 0;
      for (const oid of orderIds) {
        const o = await ctx.db.get(oid);
        if (o) notificationAmount += o.amount;
      }

      await ctx.scheduler.runAfter(0, internal.notifications.sendNewOrderNotification, {
        sellerId: storefront.sellerId,
        customerName: args.customerName,
        orderAmount: notificationAmount,
      });

      // Send email notification to seller
      await ctx.scheduler.runAfter(0, internal.notifications.sendOrderEmailNotification, {
        sellerId: storefront.sellerId,
        customerName: args.customerName,
        customerPhone: normalizedPhone,
        orderAmount: notificationAmount,
        wilaya: args.wilaya,
        productName: productNames.join(", "),
        quantity: totalQuantity,
        orderNumber: firstOrderNumber,
      });

      // Send Telegram notification to seller (if linked)
      await ctx.scheduler.runAfter(0, internal.notifications.sendOrderTelegramNotification, {
        sellerId: storefront.sellerId,
        customerName: args.customerName,
        customerPhone: normalizedPhone,
        orderAmount: notificationAmount,
        wilaya: args.wilaya,
        productName: productNames.join(", "),
        quantity: totalQuantity,
        orderNumber: firstOrderNumber,
      });
    }

    try {
      await bumpIntel(ctx, normalizedPhone, "totalOrders", 1);
    } catch (e) {
      console.error("bumpIntel failed (failing open)", e);
    }

    // Blocked orders still return success — never signal to a bot or hostile
    // customer that their order was rejected (anti-probing).
    return { orderIds, orderNumber: `ORD-${Date.now().toString(36).toUpperCase()}` };
  },
});

// Slim query for product grid — only fields needed for cards (much smaller payload)
export const getStorefrontProductsSummary = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const storefront = await ctx.db
      .query("storefronts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug.toLowerCase()))
      .first();

    if (!storefront || !storefront.isPublished) {
      return null;
    }

    const products = await ctx.db
      .query("products")
      .withIndex("by_seller_storefront", (q) =>
        q.eq("sellerId", storefront.sellerId).eq("showOnStorefront", true)
      )
      .take(200);

    const filteredProducts = storefront.settings.showOutOfStock
      ? products
      : products.filter((p) => p.status !== "out_of_stock");

    filteredProducts.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

    const categories = await ctx.db
      .query("categories")
      .withIndex("by_seller", (q) => q.eq("sellerId", storefront.sellerId))
      .collect();

    return {
      products: filteredProducts.map((p) => ({
        _id: p._id,
        _creationTime: p._creationTime,
        name: p.name,
        price: p.price,
        salePrice: p.salePrice,
        // Wholesale minimum — drives the "min. order" badge and quick-add qty.
        minOrderQuantity: p.minOrderQuantity,
        status: p.status,
        stock: p.stock,
        categoryId: p.categoryId,
        sortOrder: p.sortOrder,
        // Variants must be included so the grid "quick add" redirects to the
        // detail page for size/color selection instead of adding blindly.
        sizes: p.sizes,
        colors: p.colors,
        // Up to 4 image keys: the first is the thumbnail; the rest only drive
        // the "has multiple images" dots. Heavy fields (description, sku) are
        // dropped to keep the storefront landing payload small.
        imageKeys: p.imageKeys?.slice(0, 4),
        // Denormalized review aggregates for the grid star row.
        ratingAvg: p.ratingAvg,
        ratingCount: p.ratingCount,
      })),
      categories: categories.sort((a, b) => a.sortOrder - b.sortOrder),
    };
  },
});

// Lists every public product + category URL across all published storefronts.
// Used by app/sitemap.ts so Google can discover and index seller product pages
// (the store homepage alone doesn't expose product/category URLs to crawlers).
export const listPublishedProductPaths = query({
  args: {},
  handler: async (ctx) => {
    const storefronts = (await ctx.db.query("storefronts").collect()).filter(
      (sf) => sf.isPublished
    );

    const products: { slug: string; productId: string; updatedAt: number }[] = [];
    const categories: { slug: string; categorySlug: string; updatedAt: number }[] = [];

    for (const sf of storefronts) {
      const storeProducts = await ctx.db
        .query("products")
        .withIndex("by_seller_storefront", (q) =>
          q.eq("sellerId", sf.sellerId).eq("showOnStorefront", true)
        )
        .take(500);

      for (const p of storeProducts) {
        if (p.status === "out_of_stock" && !sf.settings.showOutOfStock) continue;
        products.push({ slug: sf.slug, productId: p._id, updatedAt: p._creationTime });
      }

      const storeCategories = await ctx.db
        .query("categories")
        .withIndex("by_seller", (q) => q.eq("sellerId", sf.sellerId))
        .collect();

      for (const c of storeCategories) {
        if (!c.slug) continue;
        categories.push({ slug: sf.slug, categorySlug: c.slug, updatedAt: c._creationTime });
      }
    }

    return { products, categories };
  },
});

// Resolves a storefront category by slug (with slugHistory fallback for 301 redirects).
// Returns the category, its parent (if any), its children (if it's a parent), and
// the products belonging to the category — for parents, that's the union of products
// directly assigned to the parent plus all products in its child categories.
export const getStorefrontCategory = query({
  args: {
    storeSlug: v.string(),
    categorySlug: v.string(),
  },
  handler: async (ctx, args) => {
    const storefront = await ctx.db
      .query("storefronts")
      .withIndex("by_slug", (q) => q.eq("slug", args.storeSlug.toLowerCase()))
      .first();

    if (!storefront || !storefront.isPublished) {
      return null;
    }

    const requested = args.categorySlug.toLowerCase();

    // Try canonical slug match first
    let category = await ctx.db
      .query("categories")
      .withIndex("by_seller_slug", (q) =>
        q.eq("sellerId", storefront.sellerId).eq("slug", requested),
      )
      .first();

    let redirectFromSlug: string | undefined;

    // Fallback: search slugHistory for a 301 redirect
    if (!category) {
      const all = await ctx.db
        .query("categories")
        .withIndex("by_seller", (q) => q.eq("sellerId", storefront.sellerId))
        .collect();
      const match = all.find((c) => (c.slugHistory ?? []).includes(requested));
      if (match) {
        category = match;
        redirectFromSlug = requested;
      }
    }

    if (!category) {
      return null;
    }

    // Parent (if any)
    let parent = null;
    if (category.parentId) {
      parent = await ctx.db.get(category.parentId);
    }

    // Children (only if this category is a parent)
    const children = await ctx.db
      .query("categories")
      .withIndex("by_seller_parent", (q) =>
        q.eq("sellerId", storefront.sellerId).eq("parentId", category!._id),
      )
      .collect();
    children.sort((a, b) => a.sortOrder - b.sortOrder);

    // Sibling categories at the same level (for nav chips on parent pages)
    const allSellerCategories = await ctx.db
      .query("categories")
      .withIndex("by_seller", (q) => q.eq("sellerId", storefront.sellerId))
      .collect();

    // Collect category ids whose products belong to this page:
    // - If this is a parent: itself + all children
    // - If this is a leaf/child: just itself
    const categoryIds: Set<string> = new Set([category._id]);
    for (const child of children) {
      categoryIds.add(child._id);
    }

    // Fetch products for the storefront and filter
    const products = await ctx.db
      .query("products")
      .withIndex("by_seller_storefront", (q) =>
        q.eq("sellerId", storefront.sellerId).eq("showOnStorefront", true)
      )
      .take(200);

    const visibleProducts = (storefront.settings.showOutOfStock
      ? products
      : products.filter((p) => p.status !== "out_of_stock")
    ).filter((p) => p.categoryId && categoryIds.has(p.categoryId));

    visibleProducts.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

    return {
      storefront,
      category,
      parent,
      children,
      siblings: allSellerCategories
        .filter((c) => (c.parentId ?? undefined) === (category!.parentId ?? undefined))
        .sort((a, b) => a.sortOrder - b.sortOrder),
      products: visibleProducts,
      redirectFromSlug,
    };
  },
});

export const getPublicOrder = query({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const order = await ctx.db.get(args.orderId);
    if (!order || (order.source !== "storefront" && order.source !== "landing_page")) {
      return null;
    }

    return {
      orderNumber: order.orderNumber,
      productName: order.productName,
      quantity: order.quantity,
      selectedSize: order.selectedSize,
      selectedColor: order.selectedColor,
      amount: order.amount,
      deliveryFee: order.deliveryFee,
      status: order.status,
      customerName: order.customerName,
      wilaya: order.wilaya,
      commune: order.commune,
      deliveryType: order.deliveryType,
      createdAt: order.createdAt,
    };
  },
});
