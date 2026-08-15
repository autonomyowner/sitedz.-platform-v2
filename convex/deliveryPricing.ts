import { query, mutation, internalQuery, MutationCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { v, ConvexError } from "convex/values";
import { requireSeller } from "./auth";
import { wilayas } from "../lib/wilayas";

// The pricing table manages the 58 official wilayas. Codes 59+ in lib/wilayas.ts
// are carrier-specific delivery centers — they fall back to the carrier API fee.
const MANAGED_WILAYA_CODES = new Set(
  wilayas.filter((w) => parseInt(w.code, 10) <= 58).map((w) => w.code)
);

function findWilayaCode(name: string): string | undefined {
  const w = wilayas.find(
    (x) => x.name.toLowerCase() === name.toLowerCase() || x.nameAr === name
  );
  return w?.code;
}

// Throws unless price is undefined (= not set) or a non-negative integer.
function validatePrice(price: number | undefined, label: string) {
  if (price === undefined) return;
  if (!Number.isInteger(price) || price < 0) {
    throw new ConvexError(`${label} must be a non-negative integer`);
  }
}

function validateRow(row: { wilayaCode: string; homePrice?: number; officePrice?: number }) {
  if (!MANAGED_WILAYA_CODES.has(row.wilayaCode)) {
    throw new ConvexError(`Unknown wilaya code: ${row.wilayaCode}`);
  }
  validatePrice(row.homePrice, "Home delivery price");
  validatePrice(row.officePrice, "Office delivery price");
}

const rowArgs = {
  wilayaCode: v.string(),
  homePrice: v.optional(v.number()),
  officePrice: v.optional(v.number()),
  isEnabled: v.boolean(),
};

async function upsertRow(
  ctx: MutationCtx,
  sellerId: Id<"sellers">,
  row: { wilayaCode: string; homePrice?: number; officePrice?: number; isEnabled: boolean }
) {
  const existing = await ctx.db
    .query("deliveryPricing")
    .withIndex("by_seller_wilaya", (q) =>
      q.eq("sellerId", sellerId).eq("wilayaCode", row.wilayaCode)
    )
    .first();

  const now = Date.now();
  if (existing) {
    // db.patch leaves omitted fields untouched, so write undefined explicitly
    // via replace to allow clearing a price.
    await ctx.db.replace(existing._id, {
      sellerId,
      wilayaCode: row.wilayaCode,
      homePrice: row.homePrice,
      officePrice: row.officePrice,
      isEnabled: row.isEnabled,
      updatedAt: now,
    });
  } else {
    await ctx.db.insert("deliveryPricing", {
      sellerId,
      wilayaCode: row.wilayaCode,
      homePrice: row.homePrice,
      officePrice: row.officePrice,
      isEnabled: row.isEnabled,
      updatedAt: now,
    });
  }
}

// ============ QUERIES ============

// All 58 wilayas merged with the seller's saved overrides + received-order
// counts per wilaya (orders store the wilaya as a name string).
export const getMyDeliveryPricing = query({
  args: {},
  handler: async (ctx) => {
    const seller = await requireSeller(ctx);

    const rows = await ctx.db
      .query("deliveryPricing")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .collect();
    const bySaved = new Map(rows.map((r) => [r.wilayaCode, r]));

    const orders = await ctx.db
      .query("orders")
      .withIndex("by_seller", (q) => q.eq("sellerId", seller._id))
      .collect();
    const orderCounts = new Map<string, number>();
    for (const order of orders) {
      const code = findWilayaCode(order.wilaya);
      if (!code) continue;
      orderCounts.set(code, (orderCounts.get(code) || 0) + 1);
    }

    return wilayas
      .filter((w) => MANAGED_WILAYA_CODES.has(w.code))
      .map((w) => {
        const saved = bySaved.get(w.code);
        return {
          wilayaCode: w.code,
          name: w.name,
          nameAr: w.nameAr,
          homePrice: saved?.homePrice,
          officePrice: saved?.officePrice,
          isEnabled: saved?.isEnabled ?? true,
          orderCount: orderCounts.get(w.code) || 0,
        };
      });
  },
});

// Internal: manual pricing row for a storefront slug + wilaya code. Used by the
// public checkout fee action — manual prices override the carrier API.
export const getManualPricingBySlug = internalQuery({
  args: { slug: v.string(), wilayaCode: v.string() },
  handler: async (ctx, args) => {
    const storefront = await ctx.db
      .query("storefronts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug.toLowerCase()))
      .first();
    if (!storefront) return null;

    const row = await ctx.db
      .query("deliveryPricing")
      .withIndex("by_seller_wilaya", (q) =>
        q.eq("sellerId", storefront.sellerId).eq("wilayaCode", args.wilayaCode)
      )
      .first();
    if (!row) return null;

    return {
      isEnabled: row.isEnabled,
      homePrice: row.homePrice,
      officePrice: row.officePrice,
    };
  },
});

// ============ MUTATIONS ============

// Single-wilaya save (inline edit / status toggle). The client sends the full
// intended state of the row; an undefined price clears it.
export const setWilayaPricing = mutation({
  args: rowArgs,
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);
    validateRow(args);
    await upsertRow(ctx, seller._id, args);
  },
});

// Batch save ("Save all" in bulk edit mode / "apply to all" helper).
export const bulkSetPricing = mutation({
  args: { rows: v.array(v.object(rowArgs)) },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);
    for (const row of args.rows) validateRow(row);
    for (const row of args.rows) {
      await upsertRow(ctx, seller._id, row);
    }
  },
});
