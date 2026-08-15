import { query, mutation } from "./_generated/server";
import { paginationOptsValidator } from "convex/server";
import { v, ConvexError } from "convex/values";
import { requireSeller, getAuthenticatedSeller } from "./auth";
import { decrementSizeStock, type SizeStockEntry } from "../lib/size-stock";
import { normalizeDzPhone } from "../lib/phone-dz";

// Bounds: keep a single export query and a single import mutation well under
// Convex's per-call read/write limits.
const EXPORT_CAP = 10000; // docs read per export (under the ~16k read limit)
const BULK_IMPORT_MAX = 500; // rows written per bulkCreateOrders call

const orderStatusValidator = v.union(
  v.literal("pending"),
  v.literal("processing"),
  v.literal("shipped"),
  v.literal("delivered"),
  v.literal("cancelled")
);

// DEPRECATED for the web dashboard: loads a seller's ENTIRE order history with
// an unbounded `.collect()`, which fails once a seller crosses ~16k lifetime
// orders (Convex per-query document-read limit). Kept only for the mobile app
// (sitedz-mobile-v2), which still calls it. New web code must use
// `listOrders` (paginated) / `getRecentOrders` / `getOrdersCounts` instead.
export const getOrders = query({
  args: {
    status: v.optional(orderStatusValidator),
  },
  handler: async (ctx, args) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return [];

    if (args.status) {
      return await ctx.db
        .query("orders")
        .withIndex("by_seller_status", (q) =>
          q.eq("sellerId", seller._id).eq("status", args.status!)
        )
        .collect();
    }

    return await ctx.db
      .query("orders")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .collect();
  },
});

// Paginated, scale-safe order listing for the dashboard. Filters by status
// and/or a creation-time window entirely server-side using the existing
// indexes (every Convex index implicitly ends with `_creationTime`, so
// `by_seller` is (sellerId, _creationTime) and `by_seller_status` is
// (sellerId, status, _creationTime)). Newest first.
export const listOrders = query({
  args: {
    paginationOpts: paginationOptsValidator,
    status: v.optional(orderStatusValidator),
    monthStart: v.optional(v.number()), // inclusive, ms
    monthEnd: v.optional(v.number()),   // exclusive, ms
  },
  handler: async (ctx, args) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) {
      return { page: [], isDone: true, continueCursor: "" };
    }

    const { status, monthStart, monthEnd } = args;
    const hasWindow = monthStart !== undefined && monthEnd !== undefined;

    if (status) {
      return await ctx.db
        .query("orders")
        .withIndex("by_seller_status", (q) =>
          hasWindow
            ? q
                .eq("sellerId", seller._id)
                .eq("status", status)
                .gte("_creationTime", monthStart!)
                .lt("_creationTime", monthEnd!)
            : q.eq("sellerId", seller._id).eq("status", status)
        )
        .order("desc")
        .paginate(args.paginationOpts);
    }

    return await ctx.db
      .query("orders")
      .withIndex("by_seller", (q) =>
        hasWindow
          ? q
              .eq("sellerId", seller._id)
              .gte("_creationTime", monthStart!)
              .lt("_creationTime", monthEnd!)
          : q.eq("sellerId", seller._id)
      )
      .order("desc")
      .paginate(args.paginationOpts);
  },
});

// Per-status counts for the orders-page filter tabs, scoped to a creation-time
// window (one month). Bounded by that window's volume. Returns null when no
// window is given ("all" view) — counting all-time would be unbounded; the UI
// simply omits the counts in that case.
export const getOrdersCounts = query({
  args: {
    monthStart: v.optional(v.number()),
    monthEnd: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return null;

    const { monthStart, monthEnd } = args;
    if (monthStart === undefined || monthEnd === undefined) return null;

    const orders = await ctx.db
      .query("orders")
      .withIndex("by_seller", (q) =>
        q
          .eq("sellerId", seller._id)
          .gte("_creationTime", monthStart)
          .lt("_creationTime", monthEnd)
      )
      .collect();

    const counts = {
      all: orders.length,
      pending: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const o of orders) {
      counts[o.status] += 1;
    }
    return counts;
  },
});

// Newest N orders for the dashboard home "Recent Orders" widget. Reads at most
// `limit` documents (default 8) via the descending index — never the full
// history.
export const getRecentOrders = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return [];

    return await ctx.db
      .query("orders")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .order("desc")
      .take(args.limit ?? 8);
  },
});

// Full order rows for CSV/Excel export, scoped to a creation-time window (one
// month) like the dashboard. Bounded by `EXPORT_CAP` so a huge seller can never
// blow the per-query read limit — the UI exports month-by-month. Newest first.
export const listOrdersForExport = query({
  args: {
    monthStart: v.optional(v.number()),
    monthEnd: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return [];

    const { monthStart, monthEnd } = args;
    const hasWindow = monthStart !== undefined && monthEnd !== undefined;

    return await ctx.db
      .query("orders")
      .withIndex("by_seller", (q) =>
        hasWindow
          ? q
              .eq("sellerId", seller._id)
              .gte("_creationTime", monthStart!)
              .lt("_creationTime", monthEnd!)
          : q.eq("sellerId", seller._id)
      )
      .order("desc")
      .take(EXPORT_CAP);
  },
});

export const getOrder = query({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return null;

    const order = await ctx.db.get(args.orderId);
    if (!order || order.sellerId !== seller._id) {
      return null;
    }

    return order;
  },
});

export const createOrder = mutation({
  args: {
    productId: v.id("products"),
    customerName: v.string(),
    customerPhone: v.optional(v.string()),
    wilaya: v.string(),
    deliveryAddress: v.optional(v.string()),
    quantity: v.number(),
    selectedSize: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);

    if (args.quantity < 1) throw new Error("Quantity must be at least 1");
    if (!args.customerName.trim()) throw new Error("Customer name is required");
    if (!args.wilaya.trim()) throw new Error("Wilaya is required");

    const product = await ctx.db.get(args.productId);
    if (!product || product.sellerId !== seller._id) {
      throw new Error("Product not found");
    }

    if (product.stock < args.quantity) {
      throw new Error("Insufficient stock");
    }

    // Per-size stock: a size is required and must have enough quantity
    let sizeDecrement: { entries: SizeStockEntry[]; total: number } | undefined;
    if (product.sizeStock !== undefined) {
      if (!args.selectedSize) {
        throw new ConvexError("A size is required for this product");
      }
      const result = decrementSizeStock(product.sizeStock, args.selectedSize, args.quantity);
      if (!result.ok) {
        throw new ConvexError(`Insufficient stock for size ${args.selectedSize}`);
      }
      sizeDecrement = result;
    }

    const now = Date.now();
    const orderNumber = `ORD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 5).toUpperCase()}`;

    const orderId = await ctx.db.insert("orders", {
      sellerId: seller._id,
      productId: args.productId,
      orderNumber,
      customerName: args.customerName,
      customerPhone: args.customerPhone,
      wilaya: args.wilaya,
      deliveryAddress: args.deliveryAddress,
      productName: product.name,
      quantity: args.quantity,
      selectedSize: args.selectedSize,
      amount: product.price * args.quantity,
      status: "pending",
      source: "dashboard",
      createdAt: now,
      updatedAt: now,
    });

    // Update product stock
    const newStock = sizeDecrement ? sizeDecrement.total : product.stock - args.quantity;
    let newStatus: "active" | "low_stock" | "out_of_stock" = "active";
    if (newStock === 0) {
      newStatus = "out_of_stock";
    } else if (newStock <= 10) {
      newStatus = "low_stock";
    }

    await ctx.db.patch(args.productId, {
      stock: newStock,
      ...(sizeDecrement ? { sizeStock: sizeDecrement.entries } : {}),
      status: newStatus,
      updatedAt: now,
    });

    return orderId;
  },
});

// Bulk-create orders from an imported leads sheet. The whole batch is attached
// to ONE seller-chosen product (lead sheets carry a product name/price, not our
// internal id). Imported orders land in the confirmation queue as
// `unconfirmed` (when confirmation is enabled) so the call team can work them.
// The caller chunks rows so each call stays <= BULK_IMPORT_MAX.
export const bulkCreateOrders = mutation({
  args: {
    productId: v.id("products"),
    rows: v.array(
      v.object({
        customerName: v.string(),
        customerPhone: v.optional(v.string()),
        wilaya: v.string(),
        commune: v.optional(v.string()),
        deliveryAddress: v.optional(v.string()),
        quantity: v.optional(v.number()),
        amount: v.optional(v.number()),
      })
    ),
  },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);

    if (args.rows.length === 0) {
      return { created: 0, skipped: 0 };
    }
    if (args.rows.length > BULK_IMPORT_MAX) {
      throw new ConvexError(`Too many rows in one batch (max ${BULK_IMPORT_MAX})`);
    }

    const product = await ctx.db.get(args.productId);
    if (!product || product.sellerId !== seller._id) {
      throw new ConvexError("Product not found");
    }

    const confirmationEnabled = seller.confirmationSettings?.enabled !== false;
    const now = Date.now();
    let stock = product.stock; // imported orders ignore per-size stock
    let created = 0;
    let skipped = 0;

    for (let i = 0; i < args.rows.length; i++) {
      const row = args.rows[i];
      if (!row.customerName.trim() || !row.wilaya.trim()) {
        skipped += 1;
        continue;
      }

      const quantity =
        row.quantity && row.quantity > 0 ? Math.floor(row.quantity) : 1;
      const phone = row.customerPhone
        ? normalizeDzPhone(row.customerPhone) ?? row.customerPhone.trim()
        : undefined;
      const amount =
        row.amount && row.amount > 0 ? row.amount : product.price * quantity;

      // Unique within the batch: timestamp + row index + random.
      const orderNumber = `ORD-${now.toString(36).toUpperCase()}-${i}${Math.random()
        .toString(36)
        .substring(2, 5)
        .toUpperCase()}`;

      await ctx.db.insert("orders", {
        sellerId: seller._id,
        productId: args.productId,
        orderNumber,
        customerName: row.customerName.trim(),
        customerPhone: phone,
        wilaya: row.wilaya.trim(),
        commune: row.commune?.trim() || undefined,
        deliveryAddress: row.deliveryAddress?.trim() || undefined,
        productName: product.name,
        quantity,
        amount,
        status: "pending",
        source: "dashboard",
        confirmationStatus: confirmationEnabled ? "unconfirmed" : undefined,
        createdAt: now,
        updatedAt: now,
      });

      stock = Math.max(0, stock - quantity);
      created += 1;
    }

    // One stock patch for the whole batch.
    if (created > 0) {
      let newStatus: "active" | "low_stock" | "out_of_stock" = "active";
      if (stock === 0) newStatus = "out_of_stock";
      else if (stock <= 10) newStatus = "low_stock";
      await ctx.db.patch(args.productId, {
        stock,
        status: newStatus,
        updatedAt: now,
      });
    }

    return { created, skipped };
  },
});

export const updateOrderStatus = mutation({
  args: {
    orderId: v.id("orders"),
    status: v.union(
      v.literal("pending"),
      v.literal("processing"),
      v.literal("shipped"),
      v.literal("delivered"),
      v.literal("cancelled")
    ),
  },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);

    const order = await ctx.db.get(args.orderId);
    if (!order || order.sellerId !== seller._id) {
      throw new Error("Order not found");
    }

    await ctx.db.patch(args.orderId, {
      status: args.status,
      updatedAt: Date.now(),
    });

    return args.orderId;
  },
});

export const submitToFulfillment = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);

    const order = await ctx.db.get(args.orderId);
    if (!order || order.sellerId !== seller._id) {
      throw new Error("Order not found");
    }

    if (order.fulfillmentStatus === "submitted_to_sitedz") {
      throw new Error("Order already submitted to fulfillment");
    }

    await ctx.db.patch(args.orderId, {
      fulfillmentStatus: "submitted_to_sitedz",
      updatedAt: Date.now(),
    });

    return args.orderId;
  },
});

export const updateFulfillmentStatus = mutation({
  args: {
    orderId: v.id("orders"),
    fulfillmentStatus: v.union(
      v.literal("pending_submission"),
      v.literal("submitted_to_sitedz"),
      v.literal("accepted"),
      v.literal("rejected")
    ),
  },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);

    const order = await ctx.db.get(args.orderId);
    if (!order || order.sellerId !== seller._id) {
      throw new Error("Order not found");
    }

    await ctx.db.patch(args.orderId, {
      fulfillmentStatus: args.fulfillmentStatus,
      updatedAt: Date.now(),
    });

    return args.orderId;
  },
});

export const deleteOrder = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);

    const order = await ctx.db.get(args.orderId);
    if (!order || order.sellerId !== seller._id) {
      throw new Error("Order not found");
    }

    await ctx.db.delete(args.orderId);
    return args.orderId;
  },
});

export const getStorefrontOrders = query({
  args: {},
  handler: async (ctx) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return [];

    const orders = await ctx.db
      .query("orders")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .filter((q) => q.eq(q.field("source"), "storefront"))
      .collect();

    return orders;
  },
});
