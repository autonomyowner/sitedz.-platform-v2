import { query, mutation, MutationCtx } from "./_generated/server";
import { v } from "convex/values";
import { requireSeller, getAuthenticatedSeller } from "./auth";
import { Doc, Id } from "./_generated/dataModel";
import { normalizeDzPhone } from "../lib/phone-dz";

const CALLBACK_DELAY_MS = 3 * 60 * 60 * 1000; // 3h
const MAX_ATTEMPTS = 3;

// ---------- phoneIntel helpers (best-effort: callers wrap in try/catch) ----------

async function getOrCreateIntel(ctx: MutationCtx, phone: string) {
  const existing = await ctx.db
    .query("phoneIntel")
    .withIndex("by_phone", (q) => q.eq("phone", phone))
    .first();
  if (existing) return existing;
  const id = await ctx.db.insert("phoneIntel", {
    phone,
    totalOrders: 0,
    confirmedCount: 0,
    cancelledCount: 0,
    noAnswerCount: 0,
    blacklistedByCount: 0,
    lastOrderAt: Date.now(),
    updatedAt: Date.now(),
  });
  return (await ctx.db.get(id))!;
}

export async function bumpIntel(
  ctx: MutationCtx,
  phone: string | null,
  field: "totalOrders" | "confirmedCount" | "cancelledCount" | "noAnswerCount" | "blacklistedByCount",
  delta: number
) {
  if (!phone) return;
  try {
    const intel = await getOrCreateIntel(ctx, phone);
    await ctx.db.patch(intel._id, {
      [field]: Math.max(0, intel[field] + delta),
      ...(field === "totalOrders" ? { lastOrderAt: Date.now() } : {}),
      updatedAt: Date.now(),
    });
  } catch (e) {
    console.error("phoneIntel update failed", e);
  }
}

// ---------- stock helper (restock on cancel/blacklist, re-decrement on unblock) ----------

async function applyStockDelta(ctx: MutationCtx, productId: Id<"products">, delta: number) {
  const product = await ctx.db.get(productId);
  if (!product) return;
  const newStock = Math.max(0, product.stock + delta);
  let status: "active" | "low_stock" | "out_of_stock" = "active";
  if (newStock === 0) status = "out_of_stock";
  else if (newStock <= 10) status = "low_stock";
  await ctx.db.patch(productId, { stock: newStock, status, updatedAt: Date.now() });
}

async function getOwnedOrder(ctx: MutationCtx, orderId: Id<"orders">, sellerId: Id<"sellers">) {
  const order = await ctx.db.get(orderId);
  if (!order || order.sellerId !== sellerId) throw new Error("Order not found");
  return order;
}

// ---------- queries ----------

export const getConfirmationQueue = query({
  args: {
    tab: v.union(
      v.literal("unconfirmed"),
      v.literal("callbacks"),
      v.literal("confirmed"),
      v.literal("cancelled"),
      v.literal("blocked")
    ),
  },
  handler: async (ctx, args) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return [];

    const byStatus = (status: Doc<"orders">["confirmationStatus"]) =>
      ctx.db
        .query("orders")
        .withIndex("by_seller_confirmation", (q) =>
          q.eq("sellerId", seller._id).eq("confirmationStatus", status)
        )
        .order("desc")
        .take(200);

    if (args.tab === "unconfirmed") {
      const orders = await byStatus("unconfirmed");
      // high risk first, then oldest first
      return orders.sort(
        (a, b) => (b.riskScore || 0) - (a.riskScore || 0) || a.createdAt - b.createdAt
      );
    }
    if (args.tab === "callbacks") {
      const orders = await byStatus("callback");
      // due callbacks first
      return orders.sort((a, b) => (a.callbackAt || 0) - (b.callbackAt || 0));
    }
    if (args.tab === "confirmed") return byStatus("confirmed");
    if (args.tab === "blocked") return byStatus("blocked");
    // cancelled tab = customer cancellations + terminal no-answers
    const [cancelled, noAnswer] = await Promise.all([
      byStatus("cancelled_by_customer"),
      byStatus("no_answer"),
    ]);
    return [...cancelled, ...noAnswer].sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const getUnconfirmedCount = query({
  args: {},
  handler: async (ctx) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return 0;
    const [unconfirmed, callbacks] = await Promise.all([
      ctx.db
        .query("orders")
        .withIndex("by_seller_confirmation", (q) =>
          q.eq("sellerId", seller._id).eq("confirmationStatus", "unconfirmed")
        )
        .collect(),
      ctx.db
        .query("orders")
        .withIndex("by_seller_confirmation", (q) =>
          q.eq("sellerId", seller._id).eq("confirmationStatus", "callback")
        )
        .collect(),
    ]);
    return unconfirmed.length + callbacks.length;
  },
});

export const getConfirmationStats = query({
  args: {},
  handler: async (ctx) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return null;
    // TODO(phase2): replace with running counters on the seller doc — .take caps
    // keep this query bounded but stats saturate at 5000 per bucket.
    const count = async (status: Doc<"orders">["confirmationStatus"]) =>
      (
        await ctx.db
          .query("orders")
          .withIndex("by_seller_confirmation", (q) =>
            q.eq("sellerId", seller._id).eq("confirmationStatus", status)
          )
          .take(5000)
      ).length;

    const [confirmed, cancelled, noAnswer, unconfirmed, callback, blockedOrders] =
      await Promise.all([
        count("confirmed"),
        count("cancelled_by_customer"),
        count("no_answer"),
        count("unconfirmed"),
        count("callback"),
        ctx.db
          .query("orders")
          .withIndex("by_seller_confirmation", (q) =>
            q.eq("sellerId", seller._id).eq("confirmationStatus", "blocked")
          )
          .take(5000),
      ]);

    const resolved = confirmed + cancelled + noAnswer;
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    return {
      confirmationRate: resolved > 0 ? Math.round((confirmed / resolved) * 100) : null,
      pending: unconfirmed + callback,
      blockedThisMonth: blockedOrders.filter((o) => o.createdAt >= monthStart.getTime()).length,
    };
  },
});

export const getBlacklist = query({
  args: {},
  handler: async (ctx) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return [];
    return ctx.db
      .query("blacklist")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .order("desc")
      .collect();
  },
});

// ---------- mutations ----------

export const recordConfirmation = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);
    const order = await getOwnedOrder(ctx, args.orderId, seller._id);
    if (order.confirmationStatus === "confirmed") return; // already confirmed — idempotent
    await ctx.db.patch(args.orderId, {
      confirmationStatus: "confirmed",
      lastConfirmationAt: Date.now(),
      ...(order.status === "pending" ? { status: "processing" as const } : {}),
      updatedAt: Date.now(),
    });
    await bumpIntel(ctx, normalizeDzPhone(order.customerPhone || ""), "confirmedCount", 1);
  },
});

export const recordNoAnswer = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);
    const order = await getOwnedOrder(ctx, args.orderId, seller._id);
    if (order.confirmationStatus === "no_answer") return; // terminal only — "callback" is intentionally re-entrant (increments attempts)
    const attempts = (order.confirmationAttempts || 0) + 1;
    if (attempts >= MAX_ATTEMPTS) {
      await ctx.db.patch(args.orderId, {
        confirmationStatus: "no_answer",
        confirmationAttempts: attempts,
        lastConfirmationAt: Date.now(),
        updatedAt: Date.now(),
      });
      await bumpIntel(ctx, normalizeDzPhone(order.customerPhone || ""), "noAnswerCount", 1);
    } else {
      await ctx.db.patch(args.orderId, {
        confirmationStatus: "callback",
        confirmationAttempts: attempts,
        lastConfirmationAt: Date.now(),
        callbackAt: Date.now() + CALLBACK_DELAY_MS,
        updatedAt: Date.now(),
      });
    }
  },
});

export const recordCustomerCancelled = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);
    const order = await getOwnedOrder(ctx, args.orderId, seller._id);
    if (order.confirmationStatus === "cancelled_by_customer") return; // already cancelled — idempotent
    await ctx.db.patch(args.orderId, {
      confirmationStatus: "cancelled_by_customer",
      status: "cancelled",
      lastConfirmationAt: Date.now(),
      updatedAt: Date.now(),
    });
    if (order.status !== "cancelled") {
      await applyStockDelta(ctx, order.productId, order.quantity); // restock
    }
    // Bumped outside the stock guard: an order cancelled via another path still
    // counts as a customer cancellation for this phone's intel.
    await bumpIntel(ctx, normalizeDzPhone(order.customerPhone || ""), "cancelledCount", 1);
  },
});

export const blacklistFromOrder = mutation({
  args: { orderId: v.id("orders"), reason: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);
    const order = await getOwnedOrder(ctx, args.orderId, seller._id);
    if (order.confirmationStatus === "blocked") return; // already blocked — idempotent
    const phone = normalizeDzPhone(order.customerPhone || "");
    if (!phone) throw new Error("Order has no valid phone");

    const existing = await ctx.db
      .query("blacklist")
      .withIndex("by_seller_phone", (q) => q.eq("sellerId", seller._id).eq("phone", phone))
      .first();
    if (!existing) {
      await ctx.db.insert("blacklist", {
        sellerId: seller._id,
        phone,
        reason: args.reason,
        createdAt: Date.now(),
      });
      await bumpIntel(ctx, phone, "blacklistedByCount", 1);
    }

    // The top guard guarantees the order isn't already blocked here.
    const wasCancelled = order.status === "cancelled";
    await ctx.db.patch(args.orderId, {
      confirmationStatus: "blocked",
      updatedAt: Date.now(),
    });
    // The order will never ship — return its stock (creation decremented it).
    if (!wasCancelled) {
      await applyStockDelta(ctx, order.productId, order.quantity);
    }
  },
});

export const removeFromBlacklist = mutation({
  args: { blacklistId: v.id("blacklist") },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);
    const entry = await ctx.db.get(args.blacklistId);
    if (!entry || entry.sellerId !== seller._id) throw new Error("Not found");
    await ctx.db.delete(args.blacklistId);
    await bumpIntel(ctx, entry.phone, "blacklistedByCount", -1);
  },
});

export const unblockOrder = mutation({
  args: { orderId: v.id("orders") },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);
    const order = await getOwnedOrder(ctx, args.orderId, seller._id);
    if (order.confirmationStatus !== "blocked") throw new Error("Order is not blocked");
    const product = await ctx.db.get(order.productId);
    if (!product || product.stock < order.quantity) {
      throw new Error("Insufficient stock to restore this order");
    }
    await applyStockDelta(ctx, order.productId, -order.quantity);
    await ctx.db.patch(args.orderId, {
      confirmationStatus: "unconfirmed",
      status: "pending" as const, // blocked orders never shipped; needs reconfirmation
      updatedAt: Date.now(),
    });
  },
});

export const updateConfirmationSettings = mutation({
  args: {
    enabled: v.boolean(),
    whatsappTemplate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);
    await ctx.db.patch(seller._id, {
      confirmationSettings: {
        enabled: args.enabled,
        whatsappTemplate: args.whatsappTemplate?.trim() || undefined,
      },
      updatedAt: Date.now(),
    });
  },
});
