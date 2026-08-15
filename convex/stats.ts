import { query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthenticatedSeller } from "./auth";

export const getDashboardStats = query({
  args: {},
  handler: async (ctx) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return { ordersToday: 0, pendingOrders: 0, monthlyRevenue: 0, totalProducts: 0 };

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTodayMs = startOfToday.getTime();

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const startOfMonthMs = startOfMonth.getTime();

    // Orders today — bounded by today's volume via an indexed _creationTime range
    // (no longer scans the whole order history).
    const todaysOrders = await ctx.db
      .query("orders")
      .withIndex("by_seller", (q) =>
        q.eq("sellerId", seller._id).gte("_creationTime", startOfTodayMs)
      )
      .collect();
    const ordersToday = todaysOrders.length;

    // Pending + processing backlog — bounded by the active (un-shipped) set via
    // the status index, not the full history.
    const pending = await ctx.db
      .query("orders")
      .withIndex("by_seller_status", (q) =>
        q.eq("sellerId", seller._id).eq("status", "pending")
      )
      .collect();
    const processing = await ctx.db
      .query("orders")
      .withIndex("by_seller_status", (q) =>
        q.eq("sellerId", seller._id).eq("status", "processing")
      )
      .collect();
    const pendingOrders = pending.length + processing.length;

    // Monthly revenue — delivered orders this month, via status index + month
    // range. Bounded by this month's delivered volume.
    const deliveredThisMonth = await ctx.db
      .query("orders")
      .withIndex("by_seller_status", (q) =>
        q
          .eq("sellerId", seller._id)
          .eq("status", "delivered")
          .gte("_creationTime", startOfMonthMs)
      )
      .collect();
    const monthlyRevenue = deliveredThisMonth.reduce((sum, order) => sum + order.amount, 0);

    const products = await ctx.db
      .query("products")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .collect();
    const totalProducts = products.length;

    return {
      ordersToday,
      pendingOrders,
      monthlyRevenue,
      totalProducts,
    };
  },
});

// Maximum orders scanned in one analytics window. Kept under the Convex
// per-query document-read limit (~16k). If a window holds more than this, we
// aggregate the most recent CAP orders and flag the result as truncated so the
// UI can say so honestly rather than throwing.
const ANALYTICS_CAP = 12000;

// Windowed, server-side analytics aggregation. Replaces the old pattern of
// shipping a seller's entire order history to the browser and aggregating
// there. Reads at most ANALYTICS_CAP+1 documents within [rangeStart, rangeEnd).
export const getAnalytics = query({
  args: {
    rangeStart: v.number(), // inclusive, ms
    rangeEnd: v.number(),   // exclusive, ms
  },
  handler: async (ctx, args) => {
    const seller = await getAuthenticatedSeller(ctx);
    if (!seller) return null;

    const scanned = await ctx.db
      .query("orders")
      .withIndex("by_seller", (q) =>
        q
          .eq("sellerId", seller._id)
          .gte("_creationTime", args.rangeStart)
          .lt("_creationTime", args.rangeEnd)
      )
      .order("desc")
      .take(ANALYTICS_CAP + 1);

    const truncated = scanned.length > ANALYTICS_CAP;
    const orders = truncated ? scanned.slice(0, ANALYTICS_CAP) : scanned;

    const ordersByStatus = {
      pending: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    const ordersByWilaya: Record<string, number> = {};
    const ordersByProduct: Record<string, number> = {};
    let totalRevenue = 0;

    for (const o of orders) {
      ordersByStatus[o.status] += 1;
      ordersByWilaya[o.wilaya] = (ordersByWilaya[o.wilaya] || 0) + 1;
      ordersByProduct[o.productName] = (ordersByProduct[o.productName] || 0) + o.quantity;
      if (o.status === "delivered") totalRevenue += o.amount;
    }

    const totalOrders = orders.length;
    const deliveredOrders = ordersByStatus.delivered;
    const cancelledOrders = ordersByStatus.cancelled;

    const topWilayas = Object.entries(ordersByWilaya)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const topProducts = Object.entries(ordersByProduct)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      totalOrders,
      deliveredOrders,
      cancelledOrders,
      totalRevenue,
      avgOrderValue: deliveredOrders > 0 ? Math.round(totalRevenue / deliveredOrders) : 0,
      ordersByStatus,
      topWilayas,
      topProducts,
      truncated,
    };
  },
});
