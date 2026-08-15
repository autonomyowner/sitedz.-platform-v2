import { query, mutation, MutationCtx } from "./_generated/server";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";
import { requireSeller } from "./auth";

const MAX_COMMENT_LENGTH = 1000;
const MAX_PENDING_PER_SESSION = 3;

// Recompute denormalized rating aggregates on a product from its approved reviews.
// Called after any approve/reject/delete so grid + detail summaries stay accurate.
async function recomputeProductRating(
  ctx: MutationCtx,
  productId: Id<"products">
) {
  const approved = await ctx.db
    .query("productReviews")
    .withIndex("by_product_status", (q) =>
      q.eq("productId", productId).eq("status", "approved")
    )
    .collect();

  const count = approved.length;
  const avg =
    count === 0
      ? 0
      : Math.round((approved.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10;

  await ctx.db.patch(productId, {
    ratingAvg: avg,
    ratingCount: count,
  });
}

// Shape returned to public storefront — never includes phone.
function toPublicReview(r: {
  _id: Id<"productReviews">;
  customerName: string;
  rating: number;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: number;
}) {
  return {
    _id: r._id,
    customerName: r.customerName,
    rating: r.rating,
    comment: r.comment,
    isVerifiedPurchase: r.isVerifiedPurchase,
    createdAt: r.createdAt,
  };
}

// ============ PUBLIC (no auth) ============

export const getProductReviews = query({
  args: {
    slug: v.string(),
    productId: v.id("products"),
  },
  handler: async (ctx, args) => {
    const storefront = await ctx.db
      .query("storefronts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug.toLowerCase()))
      .first();

    if (!storefront || !storefront.isPublished) {
      return { reviews: [], ratingAvg: 0, ratingCount: 0, enabled: false };
    }

    const enabled = storefront.settings.reviewsEnabled === true;

    const product = await ctx.db.get(args.productId);
    if (!product || product.sellerId !== storefront.sellerId) {
      return { reviews: [], ratingAvg: 0, ratingCount: 0, enabled };
    }

    const approved = await ctx.db
      .query("productReviews")
      .withIndex("by_product_status", (q) =>
        q.eq("productId", args.productId).eq("status", "approved")
      )
      .collect();

    approved.sort((a, b) => b.createdAt - a.createdAt);

    return {
      reviews: approved.map(toPublicReview),
      ratingAvg: product.ratingAvg ?? 0,
      ratingCount: product.ratingCount ?? approved.length,
      enabled,
    };
  },
});

export const createReview = mutation({
  args: {
    slug: v.string(),
    productId: v.id("products"),
    customerName: v.string(),
    rating: v.number(),
    comment: v.string(),
    phone: v.optional(v.string()),
    sessionId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const name = args.customerName.trim();
    const comment = args.comment.trim();

    if (!name) throw new Error("Name is required");
    if (!comment) throw new Error("Comment is required");
    if (comment.length > MAX_COMMENT_LENGTH) throw new Error("Comment too long");
    if (!Number.isInteger(args.rating) || args.rating < 1 || args.rating > 5) {
      throw new Error("Rating must be between 1 and 5");
    }

    const storefront = await ctx.db
      .query("storefronts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug.toLowerCase()))
      .first();

    if (!storefront || !storefront.isPublished) {
      throw new Error("Storefront not found");
    }
    if (storefront.settings.reviewsEnabled !== true) {
      throw new Error("Reviews are not enabled for this store");
    }

    const product = await ctx.db.get(args.productId);
    if (!product || product.sellerId !== storefront.sellerId) {
      throw new Error("Product not found");
    }

    // Rate-limit: cap pending reviews per anonymous session for this product
    if (args.sessionId) {
      const existing = await ctx.db
        .query("productReviews")
        .withIndex("by_product_status", (q) =>
          q.eq("productId", args.productId).eq("status", "pending")
        )
        .collect();
      const fromSession = existing.filter((r) => r.sessionId === args.sessionId);
      if (fromSession.length >= MAX_PENDING_PER_SESSION) {
        throw new Error("Too many reviews submitted. Please wait for moderation.");
      }
    }

    // Verify purchase: a phone matching any order for this product on this seller
    let isVerifiedPurchase = false;
    const phone = args.phone?.trim();
    if (phone) {
      const sellerOrders = await ctx.db
        .query("orders")
        .withIndex("by_seller", (q) => q.eq("sellerId", storefront.sellerId))
        .collect();
      isVerifiedPurchase = sellerOrders.some(
        (o) => o.productId === args.productId && o.customerPhone === phone
      );
    }

    await ctx.db.insert("productReviews", {
      productId: args.productId,
      storefrontId: storefront._id,
      sellerId: storefront.sellerId,
      customerName: name,
      rating: args.rating,
      comment,
      phone: phone || undefined,
      isVerifiedPurchase,
      status: "pending",
      sessionId: args.sessionId,
      createdAt: Date.now(),
    });

    return { ok: true };
  },
});

// ============ SELLER (auth) ============

// Resolve a review and confirm it belongs to the authenticated seller.
async function getOwnedReview(
  ctx: MutationCtx,
  reviewId: Id<"productReviews">
) {
  const seller = await requireSeller(ctx);
  const review = await ctx.db.get(reviewId);
  if (!review || review.sellerId !== seller._id) {
    throw new Error("Review not found");
  }
  return review;
}

export const getMyPendingReviews = query({
  handler: async (ctx) => {
    const seller = await requireSeller(ctx);
    const pending = await ctx.db
      .query("productReviews")
      .withIndex("by_seller_status", (q) =>
        q.eq("sellerId", seller._id).eq("status", "pending")
      )
      .collect();
    pending.sort((a, b) => b.createdAt - a.createdAt);
    return pending;
  },
});

export const getMyApprovedReviews = query({
  handler: async (ctx) => {
    const seller = await requireSeller(ctx);
    const approved = await ctx.db
      .query("productReviews")
      .withIndex("by_seller_status", (q) =>
        q.eq("sellerId", seller._id).eq("status", "approved")
      )
      .collect();
    approved.sort((a, b) => b.createdAt - a.createdAt);
    return approved;
  },
});

export const approveReview = mutation({
  args: { reviewId: v.id("productReviews") },
  handler: async (ctx, args) => {
    const review = await getOwnedReview(ctx, args.reviewId);
    await ctx.db.patch(review._id, { status: "approved" });
    await recomputeProductRating(ctx, review.productId);
    return { ok: true };
  },
});

export const rejectReview = mutation({
  args: { reviewId: v.id("productReviews") },
  handler: async (ctx, args) => {
    const review = await getOwnedReview(ctx, args.reviewId);
    await ctx.db.patch(review._id, { status: "rejected" });
    await recomputeProductRating(ctx, review.productId);
    return { ok: true };
  },
});

export const deleteReview = mutation({
  args: { reviewId: v.id("productReviews") },
  handler: async (ctx, args) => {
    const review = await getOwnedReview(ctx, args.reviewId);
    const productId = review.productId;
    await ctx.db.delete(review._id);
    await recomputeProductRating(ctx, productId);
    return { ok: true };
  },
});
