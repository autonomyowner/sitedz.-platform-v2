import { query, mutation } from "./_generated/server";
import { v, ConvexError } from "convex/values";
import { requireSeller, getAuthenticatedSeller } from "./auth";
import {
  validateSizeStock,
  reconcileSizeStock,
  sumSizeStock,
  type SizeStockEntry,
} from "../lib/size-stock";

const sizeStockValidator = v.array(v.object({ size: v.string(), stock: v.number() }));

export const getProducts = query({
  args: {},
  handler: async (ctx) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return [];

    const products = await ctx.db
      .query("products")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .collect();

    return products;
  },
});

export const getProductCountsByCategory = query({
  args: {},
  handler: async (ctx) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return {} as Record<string, number>;

    const products = await ctx.db
      .query("products")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .collect();

    // Count products per category id (own count). For parent categories,
    // we sum descendants client-side using the categories tree.
    const ownCounts: Record<string, number> = {};
    for (const p of products) {
      if (p.categoryId) {
        ownCounts[p.categoryId] = (ownCounts[p.categoryId] ?? 0) + 1;
      }
    }

    // Aggregate parent counts (parent count = own + sum of children's own counts)
    const categories = await ctx.db
      .query("categories")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .collect();

    const result: Record<string, number> = { ...ownCounts };
    for (const c of categories) {
      if (!c.parentId) {
        // For top-level categories, add child counts
        const childIds = categories.filter((x) => x.parentId === c._id).map((x) => x._id);
        let total = ownCounts[c._id] ?? 0;
        for (const cid of childIds) {
          total += ownCounts[cid] ?? 0;
        }
        result[c._id] = total;
      }
    }

    return result;
  },
});

export const getProduct = query({
  args: { productId: v.id("products") },
  handler: async (ctx, args) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return null;

    const product = await ctx.db.get(args.productId);
    if (!product || product.sellerId !== seller._id) {
      return null;
    }

    return product;
  },
});

// Query to get products by seller ID (for internal API use)
export const getProductsBySeller = query({
  args: { sellerId: v.id("sellers") },
  handler: async (ctx, args) => {
    const products = await ctx.db
      .query("products")
      .withIndex("by_seller", (q) => q.eq("sellerId", args.sellerId))
      .collect();

    return products;
  },
});

export const createProduct = mutation({
  args: {
    name: v.string(),
    sku: v.string(),
    stock: v.number(),
    price: v.number(),
    description: v.optional(v.string()),
    imageKeys: v.optional(v.array(v.string())),
    categoryId: v.optional(v.id("categories")),
    showOnStorefront: v.optional(v.boolean()),
    salePrice: v.optional(v.number()),
    minOrderQuantity: v.optional(v.number()),
    sizes: v.optional(v.array(v.string())),
    sizeStock: v.optional(sizeStockValidator),
    colors: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);

    // Validate numeric inputs. ConvexError (not plain Error) so the real
    // message reaches the client instead of being masked as "Server Error".
    if (args.stock < 0) throw new ConvexError("Stock cannot be negative");
    if (args.price < 0) throw new ConvexError("Price cannot be negative");
    if (args.salePrice !== undefined && args.salePrice < 0) throw new ConvexError("Sale price cannot be negative");
    if (args.minOrderQuantity !== undefined && (!Number.isInteger(args.minOrderQuantity) || args.minOrderQuantity < 1)) {
      throw new ConvexError("Minimum order quantity must be a whole number of at least 1");
    }
    if (!args.name.trim()) throw new ConvexError("Product name is required");
    if (!args.sku.trim()) throw new ConvexError("SKU is required");

    // Per-size stock: total is always the server-computed sum
    let stock = args.stock;
    if (args.sizeStock !== undefined) {
      if (!args.sizes || args.sizes.length === 0) {
        throw new ConvexError("Sizes are required for per-size stock");
      }
      const check = validateSizeStock(args.sizes, args.sizeStock);
      if (!check.ok) throw new ConvexError(check.error);
      stock = sumSizeStock(args.sizeStock);
    }

    const now = Date.now();

    // Determine status based on stock
    let status: "active" | "low_stock" | "out_of_stock" = "active";
    if (stock === 0) {
      status = "out_of_stock";
    } else if (stock <= 10) {
      status = "low_stock";
    }

    // Get the highest sort order for this seller
    const products = await ctx.db
      .query("products")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .collect();

    const maxSortOrder = products.length > 0
      ? Math.max(...products.map((p) => p.sortOrder || 0))
      : -1;

    const productId = await ctx.db.insert("products", {
      sellerId: seller._id,
      name: args.name,
      sku: args.sku,
      stock,
      price: args.price,
      status,
      description: args.description,
      imageKeys: args.imageKeys,
      categoryId: args.categoryId,
      showOnStorefront: args.showOnStorefront ?? false,
      salePrice: args.salePrice,
      minOrderQuantity: args.minOrderQuantity,
      sizes: args.sizes,
      sizeStock: args.sizeStock,
      colors: args.colors,
      sortOrder: maxSortOrder + 1,
      createdAt: now,
      updatedAt: now,
    });

    return productId;
  },
});

export const updateProduct = mutation({
  args: {
    productId: v.id("products"),
    name: v.optional(v.string()),
    sku: v.optional(v.string()),
    stock: v.optional(v.number()),
    price: v.optional(v.number()),
    description: v.optional(v.string()),
    imageKeys: v.optional(v.array(v.string())),
    categoryId: v.optional(v.id("categories")),
    showOnStorefront: v.optional(v.boolean()),
    salePrice: v.optional(v.number()),
    // null clears the minimum (field removed from the doc)
    minOrderQuantity: v.optional(v.union(v.number(), v.null())),
    sizes: v.optional(v.array(v.string())),
    sizeStock: v.optional(v.union(sizeStockValidator, v.null())),
    colors: v.optional(v.array(v.string())),
    sortOrder: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);

    const product = await ctx.db.get(args.productId);
    if (!product || product.sellerId !== seller._id) {
      throw new Error("Product not found");
    }

    // Validate numeric inputs
    if (args.stock !== undefined && args.stock < 0) throw new Error("Stock cannot be negative");
    if (args.price !== undefined && args.price < 0) throw new Error("Price cannot be negative");
    if (args.salePrice !== undefined && args.salePrice < 0) throw new Error("Sale price cannot be negative");
    if (args.minOrderQuantity !== undefined && args.minOrderQuantity !== null &&
        (!Number.isInteger(args.minOrderQuantity) || args.minOrderQuantity < 1)) {
      throw new ConvexError("Minimum order quantity must be a whole number of at least 1");
    }
    if (args.name !== undefined && !args.name.trim()) throw new Error("Product name is required");
    if (args.sku !== undefined && !args.sku.trim()) throw new Error("SKU is required");

    const updates: Record<string, unknown> = { updatedAt: Date.now() };
    if (args.name !== undefined) updates.name = args.name;
    if (args.sku !== undefined) updates.sku = args.sku;
    if (args.price !== undefined) updates.price = args.price;
    if (args.description !== undefined) updates.description = args.description;
    if (args.imageKeys !== undefined) updates.imageKeys = args.imageKeys;
    if (args.categoryId !== undefined) updates.categoryId = args.categoryId;
    if (args.showOnStorefront !== undefined) updates.showOnStorefront = args.showOnStorefront;
    if (args.salePrice !== undefined) updates.salePrice = args.salePrice;
    if (args.minOrderQuantity !== undefined) updates.minOrderQuantity = args.minOrderQuantity ?? undefined;
    if (args.sizes !== undefined) updates.sizes = args.sizes;
    if (args.colors !== undefined) updates.colors = args.colors;
    if (args.sortOrder !== undefined) updates.sortOrder = args.sortOrder;

    // Resolve per-size stock. When active, total stock is always the
    // server-computed sum and any client-sent total is ignored.
    const effectiveSizes = args.sizes !== undefined ? args.sizes : (product.sizes ?? []);
    let nextSizeStock: SizeStockEntry[] | undefined;
    if (args.sizeStock === null) {
      // Seller turned per-size tracking off — keep the last computed total
      updates.sizeStock = undefined;
    } else if (args.sizeStock !== undefined) {
      if (effectiveSizes.length === 0) {
        throw new ConvexError("Sizes are required for per-size stock");
      }
      const check = validateSizeStock(effectiveSizes, args.sizeStock);
      if (!check.ok) throw new ConvexError(check.error);
      nextSizeStock = args.sizeStock;
      updates.sizeStock = nextSizeStock;
    } else if (product.sizeStock !== undefined) {
      if (effectiveSizes.length === 0) {
        // All sizes removed — per-size tracking no longer applies
        updates.sizeStock = undefined;
      } else if (args.sizes !== undefined) {
        nextSizeStock = reconcileSizeStock(effectiveSizes, product.sizeStock);
        updates.sizeStock = nextSizeStock;
      } else {
        nextSizeStock = product.sizeStock;
      }
    }

    if (nextSizeStock !== undefined) {
      const total = sumSizeStock(nextSizeStock);
      updates.stock = total;
      updates.status = total === 0 ? "out_of_stock" : total <= 10 ? "low_stock" : "active";
    } else if (args.stock !== undefined) {
      updates.stock = args.stock;
      // Auto-update status based on stock
      if (args.stock === 0) {
        updates.status = "out_of_stock";
      } else if (args.stock <= 10) {
        updates.status = "low_stock";
      } else {
        updates.status = "active";
      }
    }

    await ctx.db.patch(args.productId, updates);
    return args.productId;
  },
});

export const updateStock = mutation({
  args: {
    productId: v.id("products"),
    stock: v.number(),
  },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);

    if (args.stock < 0) throw new Error("Stock cannot be negative");

    const product = await ctx.db.get(args.productId);
    if (!product || product.sellerId !== seller._id) {
      throw new Error("Product not found");
    }

    if (product.sizeStock !== undefined) {
      throw new ConvexError("This product uses per-size stock. Edit size quantities from the product editor.");
    }

    // Determine status based on stock
    let status: "active" | "low_stock" | "out_of_stock" = "active";
    if (args.stock === 0) {
      status = "out_of_stock";
    } else if (args.stock <= 10) {
      status = "low_stock";
    }

    await ctx.db.patch(args.productId, {
      stock: args.stock,
      status,
      updatedAt: Date.now(),
    });

    return args.productId;
  },
});

export const deleteProduct = mutation({
  args: {
    productId: v.id("products"),
  },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);

    const product = await ctx.db.get(args.productId);
    if (!product || product.sellerId !== seller._id) {
      throw new Error("Product not found");
    }

    await ctx.db.delete(args.productId);
    return args.productId;
  },
});

export const updateStorefrontVisibility = mutation({
  args: {
    productId: v.id("products"),
    showOnStorefront: v.boolean(),
  },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);

    const product = await ctx.db.get(args.productId);
    if (!product || product.sellerId !== seller._id) {
      throw new Error("Product not found");
    }

    await ctx.db.patch(args.productId, {
      showOnStorefront: args.showOnStorefront,
      updatedAt: Date.now(),
    });

    return args.productId;
  },
});

export const reorderProducts = mutation({
  args: {
    productIds: v.array(v.id("products")),
  },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);

    for (let i = 0; i < args.productIds.length; i++) {
      const product = await ctx.db.get(args.productIds[i]);
      if (!product || product.sellerId !== seller._id) {
        throw new Error("Product not found");
      }
      await ctx.db.patch(args.productIds[i], { sortOrder: i });
    }

    return true;
  },
});
