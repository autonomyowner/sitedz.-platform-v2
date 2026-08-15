# Per-Size Stock Quantities — Design

**Date**: 2026-06-11
**Status**: Approved
**Requested by**: Seller feature request — e.g. 50 total stock split as 20 S / 10 M / 20 L

## Problem

Products support an optional `sizes: string[]` list and orders record `selectedSize`, but inventory is a single `stock` number. Sellers who stock the same product in multiple sizes cannot track how many units remain per size, so a size can sell out while the storefront still offers it.

## Decisions (settled with user)

- **Per size only** — no size×color matrix. `colors` stays informational.
- **Optional per product** — sellers who don't enable it see zero change.
- **Sold-out sizes render disabled/crossed-out** on the storefront, not hidden.
- **Total stock is auto-summed** from size quantities when per-size stock is enabled; the total field becomes read-only for that product. The server computes the sum — clients never set total directly for per-size products.

## Out of Scope

- Size×color variant matrix (would need a `productVariants` table — revisit if sellers ask).
- Restock on order cancellation (does not exist today for total stock either).
- Per-size stock in the mobile app (`sitedz-mobile-v2`) — dashboard/web only for now.

## Architecture

### Schema (`convex/schema.ts`)

Add to `products`:

```typescript
sizeStock: v.optional(v.array(v.object({ size: v.string(), stock: v.number() })))
```

- `undefined` → product behaves exactly as today (backward compatible, no migration).
- When present, entries correspond 1:1 with the `sizes` array (same names, array form preserves size ordering S→M→L).
- Invariant: `product.stock === sum(sizeStock[].stock)` whenever `sizeStock` is set. The server enforces this on every write.

### Pure helper (`lib/size-stock.ts`)

Unit-testable pure functions (same pattern as the COD helper libs):

- `sumSizeStock(entries)` → total
- `reconcileSizeStock(sizes, existingEntries)` → entries matching the new sizes list (removed sizes dropped, new sizes start at 0, existing quantities preserved)
- `decrementSizeStock(entries, size, quantity)` → `{ entries, total }` or a typed error when the size is missing or has insufficient stock
- `validateSizeStock(sizes, entries)` → checks names match `sizes` and every quantity is a non-negative integer

### Product mutations (`convex/products.ts`)

`createProduct` / `updateProduct` accept optional `sizeStock`:

- Validate via `validateSizeStock`; reject quantities < 0 or names not in `sizes`.
- When `sizeStock` is provided, the server sets `stock = sumSizeStock(...)` and derives `status` from that total (same thresholds: 0 → `out_of_stock`, ≤10 → `low_stock`, else `active`). Any client-sent `stock` is ignored for per-size products.
- When `sizes` changes on a product that has `sizeStock`, entries are reconciled with `reconcileSizeStock` and total/status recomputed.
- Disabling: `updateProduct` takes `sizeStock: v.optional(v.union(v.array(...), v.null()))` — passing `null` clears per-size tracking (field unset on the doc) and leaves the last computed total as the editable `stock`. Omitting the arg leaves it unchanged.

### Order creation

Both stock writers handle per-size decrement:

- `convex/publicOrders.ts:createPublicOrder` — for each item: if the product has `sizeStock` and the item has `selectedSize`, decrement that size via `decrementSizeStock` (throws insufficient-stock per size), patch `sizeStock`, recomputed `stock`, and `status` together. If the product has `sizeStock` but the item has no `selectedSize`, reject — the storefront UI already requires picking a size when sizes exist.
- `convex/orders.ts:createOrder` (dashboard manual order) — gains optional `selectedSize` arg with the same logic; stored on the order like storefront orders.

### Dashboard UI (`app/dashboard/products/page.tsx`)

In the existing sizes section of the product form:

- When ≥1 size is added, show a toggle: "تحديد الكمية لكل مقاس" (optional).
- Toggle ON → each size chip gets a small number input; the total stock field shows the live auto-sum and becomes read-only.
- Toggle OFF → quantity inputs disappear; total stock is editable again (per-size data cleared on save).
- Manual new-order form: when the chosen product has sizes, show a size dropdown (required if the product has `sizeStock`).
- New strings added to `lib/translations.ts` in all three languages (ar/en/fr). Dashboard microcopy in Arabic follows the DZ Darija rules.

### Storefront UI

- `components/storefront/ProductDetailClient.tsx` — size buttons with 0 remaining render disabled with strikethrough styling and cannot be selected; quantity stepper caps at the selected size's remaining stock.
- `components/landing-page/LandingPageOrderForm.tsx` (and `ClassicCodTemplate` size picker if separate) — same disabled treatment.
- `getPublicProduct` must include `sizeStock` in its response (verify the summary query `getStorefrontProductsSummary` stays slim — grid does not need per-size data).
- Server-side stock check in `createPublicOrder` remains the source of truth; client caps are UX only.

### Telegram bot (`convex/telegram.ts`)

The bot's stock-update command on a product with `sizeStock` replies that this product's stock is managed per-size from the dashboard, and does not write. Prevents silent drift between total and size quantities.

## Error Handling

- Per-size insufficient stock throws with the size name in the message so checkout can surface which size ran out.
- `validateSizeStock` failures throw `ConvexError` (seller-facing, per project convention).
- Orders for a sized product without a size selection are rejected server-side.

## Testing

- Unit tests for `lib/size-stock.ts`: sum, reconcile (add/remove/rename sizes), decrement (happy path, missing size, insufficient, exact-to-zero), validate.
- Manual verification: create per-size product → storefront shows sizes → order a size → per-size and total stock both decrement → size hitting 0 shows disabled → all sizes at 0 → product `out_of_stock`.

## Affected Files

| File | Change |
|---|---|
| `convex/schema.ts` | `sizeStock` field on `products` |
| `lib/size-stock.ts` (new) | pure helpers + tests |
| `convex/products.ts` | accept/validate `sizeStock`, auto-sum total |
| `convex/publicOrders.ts` | per-size decrement in `createPublicOrder` |
| `convex/orders.ts` | optional `selectedSize` + per-size decrement |
| `convex/telegram.ts` | guard stock command for per-size products |
| `app/dashboard/products/page.tsx` | per-size toggle + quantity inputs, read-only total |
| `components/storefront/ProductDetailClient.tsx` | disabled sold-out sizes, qty cap |
| `components/landing-page/LandingPageOrderForm.tsx` | disabled sold-out sizes |
| `lib/translations.ts` | new keys (ar/en/fr) |
