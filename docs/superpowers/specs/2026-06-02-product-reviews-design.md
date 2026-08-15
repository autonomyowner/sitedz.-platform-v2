# Product Reviews — Design Spec

**Date:** 2026-06-02
**Status:** Approved (brainstorm)

## Goal

Let storefront customers leave **star-rated reviews + text comments** on product pages, to boost
conversion through social proof. This is a "sell more" / marketing feature. Algerian COD context:
anonymous customers, competitor sabotage is real, trust matters.

## Decisions (locked)

| Decision | Choice |
|---|---|
| Review content | **Star rating (1–5) + text comment + name** |
| Moderation | **Approve-first** — reviews land in a pending queue; only approved ones show publicly |
| Who can review | **Anyone**; reviewers who enter a phone matching a real order get a **✓ Verified purchase** badge |
| Enable | **Storefront-wide toggle** (`settings.reviewsEnabled`), default OFF |
| Display | Product **detail page** (full section + average) AND product **grid cards** (`★ 4.8 (23)`) |
| Grid performance | **Denormalize** `ratingAvg` + `ratingCount` onto the `products` row, recomputed on approve/delete |

## Data Model

### New table `productReviews`
```ts
productReviews: defineTable({
  productId: v.id("products"),
  storefrontId: v.id("storefronts"),
  sellerId: v.id("sellers"),
  customerName: v.string(),        // shown publicly
  rating: v.number(),              // 1–5
  comment: v.string(),
  phone: v.optional(v.string()),   // NEVER shown publicly; used only for verification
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
  .index("by_seller_status", ["sellerId", "status"])
```

### `products` table — two new optional fields
```ts
ratingAvg: v.optional(v.number()),   // average of approved reviews, 1 decimal
ratingCount: v.optional(v.number()), // count of approved reviews
```
Kept in sync by a shared helper `recomputeProductRating(ctx, productId)` called after any
approve/reject/delete. Recompute reads `by_product_status` for `approved`, computes avg + count,
and patches the product. (Numbers change only on moderation events, so drift is impossible.)

### `storefronts.settings` — one new field
```ts
settings: v.object({
  autoFulfillment: v.boolean(),
  showOutOfStock: v.boolean(),
  reviewsEnabled: v.optional(v.boolean()),  // default treated as false
})
```

## Convex Functions

### Public (no auth) — `convex/reviews.ts`
- `getProductReviews({ slug, productId })` — returns `{ reviews: approved[], ratingAvg, ratingCount }`.
  Validates storefront published + product belongs to seller. Reviews exclude `phone` from payload.
- `createReview({ slug, productId, customerName, rating, comment, phone?, sessionId })`:
  1. Validate: name non-empty, rating ∈ 1..5, comment non-empty (cap length ~1000), storefront published & `reviewsEnabled`.
  2. Rate-limit: max ~3 pending reviews per `sessionId` per product (cheap guard against spam floods).
  3. If `phone` provided → check `orders` for a delivered/any order with that `customerPhone` on this `productId` → `isVerifiedPurchase`.
  4. Insert `status: "pending"`. Returns `{ ok: true }`.

### Seller (auth via `requireSeller`) — in `convex/reviews.ts`
- `getMyPendingReviews()` — all `pending` reviews for the seller (moderation queue), newest first.
- `getMyReviews({ status? })` — approved/all, for the manage view.
- `approveReview({ reviewId })` — set `approved`, then `recomputeProductRating`.
- `rejectReview({ reviewId })` — set `rejected`, then `recomputeProductRating` (no-op if was pending).
- `deleteReview({ reviewId })` — delete, then `recomputeProductRating`.
- All seller mutations verify the review's `sellerId === authenticated seller`.

## Grid wiring
`getStorefrontProductsSummary` already maps from the product row — add `ratingAvg` + `ratingCount`
to the mapped output (zero extra queries). `getStorefrontProducts` returns full docs already.

## Customer UX (storefront product page)

`ProductDetailClient.tsx`, gated on `storefront.settings.reviewsEnabled`:
- **Summary**: average stars + `(N تقييم)` near the title / under price.
- **Reviews section** (below description / above related products): list of approved reviews
  — name, star row, comment, relative date, green **✓ شراء موثّق** badge when verified.
- **"اكتب تقييمك" button** → inline form: name, 1–5 star picker, comment textarea, phone
  (with note: *"رقمك يبقى خاص — كيخدم باش نأكدو الشراء"*). On submit → `createReview`,
  show *"شكراً! تقييمك راح يبان بعد المراجعة."*
- All copy trilingual via `localText()`. Arabic = **Algerian Darija** for the storefront-facing
  microcopy (per CLAUDE.md content rules); keep it short and natural.

### Grid card (`ProductCard.tsx`)
- When `ratingCount > 0`: show a small `★ 4.8 (23)` row under the price. Hidden if no reviews.

## Seller UX (dashboard)

New page **`/dashboard/reviews`** + sidebar nav link "التقييمات / Reviews":
- **Pending tab**: moderation queue — each card shows product, name, stars, comment, verified badge,
  with **Approve** / **Reject** buttons.
- **Published tab**: approved reviews with **Delete**.
- Gated like other premium pages? No — reviews moderation is core to using the feature, so use
  `requireSeller` (not `requireActiveSeller`). The storefront *display* toggle lives in storefront
  settings (which is itself gated by trial/activation already).
- The `reviewsEnabled` toggle is added to `components/storefront-builder/SettingsSection.tsx`
  alongside `autoFulfillment` / `showOutOfStock`, wired through `updateStorefront`.

## i18n
Add keys to `lib/translations.ts` for dashboard strings (`t.reviews.*`): nav label, page title,
tabs, approve/reject/delete, empty states, "verified purchase". Storefront inline strings use
`localText()`.

## Out of scope (YAGNI)
- Photo attachments on reviews.
- Per-product enable/disable (storefront-wide only).
- Editing a submitted review by the customer.
- Replies to reviews by seller.
- Email/push notification on new review (could add later; not now).

## Files touched
- `convex/schema.ts` — new table + product fields + settings field
- `convex/reviews.ts` — NEW (public + seller functions, recompute helper)
- `convex/publicOrders.ts` — add ratingAvg/ratingCount to summary mapping
- `convex/storefronts.ts` — accept `reviewsEnabled` in settings validator + create default
- `components/storefront/ProductDetailClient.tsx` — reviews section + form + summary
- `components/storefront/ProductCard.tsx` — grid star row
- `components/storefront-builder/SettingsSection.tsx` — enable toggle
- `components/dashboard/Sidebar.tsx` — nav link
- `app/dashboard/reviews/page.tsx` — NEW moderation page (+ client component)
- `lib/translations.ts` — `t.reviews.*` keys (ar/en/fr)

## Deployment
Schema + new convex functions ⇒ MUST `npx convex deploy --yes` before `git push` (per CLAUDE.md).
