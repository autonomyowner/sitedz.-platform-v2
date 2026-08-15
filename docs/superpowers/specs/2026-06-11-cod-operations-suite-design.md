# COD Operations Suite — Design

**Date:** 2026-06-11
**Status:** Approved (Phase 1)
**Goal:** Make sitedz the best platform in Algeria for running COD operations — neutralize DZBuild's headline "fake order filtering" feature and go beyond it with a confirmation workflow nobody else has.

## Background

Algeria is ~95% cash-on-delivery. The two biggest operational costs for sellers are (1) fake/junk orders and (2) the manual phone-confirmation grind that determines the return (روتور) rate. DZBuild markets fake-order filtering as its flagship feature. sitedz has the infrastructure to leapfrog it: real-time Convex backend, an AI/WhatsApp stack, and a self-hosted WhatsApp gateway (`whatsapp-gateway/`, currently **down** at `wa.sitedz.com`).

**Phase 1 (this spec):** fake-order shield + confirmation queue + one-tap `wa.me` deep links. Zero external dependencies.
**Phase 2 (out of scope, designed-for):** true WhatsApp auto-send + reply parsing once the gateway is redeployed.

## Decisions Made

1. **Blacklist scope:** per-seller blacklist + platform-wide network signals (phoneIntel). Network effect is the moat.
2. **Enforcement:** invalid phone format → rejected at checkout; seller-blacklisted → silently accepted but `blocked` (never notified, never decrements stock); medium risk → accepted + flagged with a risk badge.
3. **Approach:** one suite, shared schema foundation, phased delivery (Approach A).

## 1. Schema (all additive — no migration)

### `orders` — new optional fields

```typescript
riskScore: v.optional(v.number()),          // 0–100
riskFlags: v.optional(v.array(v.string())), // "duplicate_recent" | "network_risk" | "network_blacklisted" | "blacklisted"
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
```

New index: `by_seller_confirmation: ["sellerId", "confirmationStatus"]`.

Orders created via `createPublicOrder` get `confirmationStatus: "unconfirmed"` (or `"blocked"`). Dashboard-created orders and pre-existing orders have `undefined` — treated as "not in the confirmation workflow" by the UI.

### New table `blacklist`

```typescript
blacklist: defineTable({
  sellerId: v.id("sellers"),
  phone: v.string(),            // normalized (0XXXXXXXXX)
  reason: v.optional(v.string()),
  createdAt: v.number(),
})
  .index("by_seller_phone", ["sellerId", "phone"])
  .index("by_phone", ["phone"]),
```

### New table `phoneIntel` (platform-wide aggregate — the network moat)

```typescript
phoneIntel: defineTable({
  phone: v.string(),            // normalized, one row per phone
  totalOrders: v.number(),
  confirmedCount: v.number(),
  cancelledCount: v.number(),   // cancelled_by_customer outcomes
  noAnswerCount: v.number(),    // orders that ended ≥3 attempts without confirmation
  blacklistedByCount: v.number(), // distinct sellers who blacklisted this phone
  lastOrderAt: v.number(),
  updatedAt: v.number(),
}).index("by_phone", ["phone"]),
```

Updated when: an order is created (+totalOrders), a confirmation outcome is recorded, a blacklist entry is added/removed. **Never exposed raw to sellers** — only consumed by the risk scorer.

### `sellers` — new optional field

```typescript
confirmationSettings: v.optional(v.object({
  enabled: v.boolean(),                    // default true for storefront orders
  whatsappTemplate: v.optional(v.string()), // overrides the default Darija template
})),
```

## 2. Fake-Order Shield

### Phone normalization — `lib/phone-dz.ts` (shared, pure)

- Strip spaces, dashes, dots; map `+213` / `00213` prefix → `0`.
- Valid Algerian mobile: `/^0[567]\d{8}$/`.
- Exports: `normalizeDzPhone(raw): string | null`, `isValidDzMobile(raw): boolean`.
- Used by: `CheckoutForm` (client-side validation with trilingual error), `createPublicOrder` (server-side enforcement — invalid phone throws a polite error), blacklist mutations, risk scorer.

### Risk scoring — pure function in `convex/lib/riskScore.ts`

Inputs: normalized phone, seller's blacklist hit, recent same-seller orders, phoneIntel row. Output: `{ score, flags }`.

| Signal | Flag | Score |
|---|---|---|
| Phone on this seller's blacklist | `blacklisted` | = 100, order `blocked` |
| Same phone + same seller within 24h, or 3+ pending orders for this seller | `duplicate_recent` | +30 |
| phoneIntel: `cancelledCount + noAnswerCount ≥ 3` and `> confirmedCount` | `network_risk` | +40 |
| phoneIntel: `blacklistedByCount ≥ 2` | `network_blacklisted` | +30 |

Bands: **≥70 high (red)**, **30–69 medium (amber)**, **<30 none**. Score capped at 100.

### Behavior in `createPublicOrder`

1. Normalize + validate phone → invalid throws (checkout shows trilingual message).
2. Compute risk **wrapped in try/catch — fail open** (score 0 on any error; the shield must never break checkout).
3. `blocked` orders: inserted with `confirmationStatus: "blocked"`, customer sees the normal success page, **stock NOT decremented**, push + email notifications **skipped**.
4. All other orders: inserted with `riskScore`/`riskFlags` + `confirmationStatus: "unconfirmed"`, normal flow.
5. Upsert phoneIntel (+totalOrders).

## 3. Confirmation Queue — `/dashboard/confirmations`

New sidebar entry (with unconfirmed-count badge). Tabs:

1. **للتأكيد / To confirm** — `unconfirmed`, sorted high-risk first then oldest
2. **معاودة / Callbacks** — `callback` where `callbackAt ≤ now` surfaces at top
3. **مؤكدة / Confirmed**
4. **ملغية / Cancelled** — `cancelled_by_customer` + terminal `no_answer`
5. **محظورة / Blocked**

Row: customer name, phone, product, amount, wilaya, risk badge (red/amber with flags tooltip), attempts count. Actions:

| Action | Effect |
|---|---|
| ✅ Confirm | `confirmationStatus: "confirmed"`; order `status` auto-advances `pending → processing`; phoneIntel `confirmedCount++` |
| 📵 No answer | `confirmationAttempts++`; attempts 1–2 → `confirmationStatus: "callback"`, `callbackAt = now + 3h`; attempt 3 → `confirmationStatus: "no_answer"` (terminal) + phoneIntel `noAnswerCount++` |
| ❌ Customer cancelled | `confirmationStatus: "cancelled_by_customer"`, order `status: "cancelled"`, stock restored, phoneIntel `cancelledCount++` |
| 🚫 Blacklist | insert into `blacklist` (skip if this seller already listed the phone), `confirmationStatus: "blocked"`, phoneIntel `blacklistedByCount++` on first add / `--` on remove |
| 💬 WhatsApp | open `https://wa.me/213XXXXXXXXX?text=<encoded template>` |
| 📞 Call | `tel:` link |

Stats strip: confirmation rate ( confirmed / (confirmed+cancelled+no-answer-final) ), pending count, blocked-this-month count ("الكوموندات الفايحة اللي صدّيناهم").

**Delivery integration:** `DeliveryOrderActions` ("Send to [Provider]") shows a warning when `confirmationStatus` is `unconfirmed`/`callback` — not a hard block.

**Blacklist management:** small section in the queue page (or Settings) listing the seller's blacklisted phones with remove buttons.

### Default WhatsApp template (Algerian Darija — per tone guide)

```
سلام {name}، معاك {boutique} 🌟
وصلتنا الكوموند تاعك: {product} بـ {amount} دج، ليفريزون لـ {wilaya}.
باش نأكدو الكوموند، جاوبنا هنا: أكد ✅ ولا ألغي ❌
يعطيك الصحة 🙏
```

Placeholders resolved client-side before building the `wa.me` URL. Seller can edit the template in Settings (`confirmationSettings.whatsappTemplate`).

## 4. Phase 2 Hooks (not built now)

- On order create, a scheduled Convex action calls the gateway `/api/sellers/{sellerId}/send` when `whatsappSessions.status === "connected"`.
- Incoming-message handler (`/api/whatsapp/incoming`) parses أكد/نعم/واه/1 → `confirmed`, ألغي/لا/2 → `cancelled_by_customer`, matching by sender phone against recent unconfirmed orders.
- Prereqs: redeploy `wa.sitedz.com`; move `NEXT_PUBLIC_WHATSAPP_GATEWAY_SECRET` out of client-visible vars (it currently ships in the JS bundle — security issue to fix at that time).

## 5. i18n

- New `t.confirmations` section in `lib/translations.ts` — all three languages (ar/en/fr), Arabic following existing dashboard tone.
- Checkout phone-validation error added to storefront strings via `localText()` where appropriate.
- Customer-facing WhatsApp template: 100% Algerian Darija (no Moroccan, no MSA) per `sitedz-tone-dz.md`.

## 6. Error Handling

- Shield fails open (try/catch around scoring; checkout never breaks).
- phoneIntel upsert failures are swallowed (logged) — intel is best-effort.
- Queue mutations use `requireSeller()` (basic order ops are not gated behind trial/activation); blacklist mutations likewise scoped to the owning seller.
- Blocked orders remain visible to the seller (Blocked tab) so false positives can be rescued: an "unblock" action sets `confirmationStatus: "unconfirmed"` and decrements stock at that point (with stock availability check).

## 7. Testing

- Unit tests for `normalizeDzPhone` / `isValidDzMobile` and the risk scorer (pure functions).
- Manual end-to-end on dev Convex (`effervescent-dachshund-947`): place storefront orders with valid/invalid/duplicate/blacklisted phones; walk an order through every queue action.

## 8. Deploy

Schema changes under `convex/` → per CLAUDE.md: `npx convex deploy --yes` first, then commit + push to `main` (GitHub Actions deploys the frontend).

## Out of Scope (YAGNI'd)

- WhatsApp auto-send / reply parsing (Phase 2)
- Admin-managed global blacklist UI
- SMS channel, AI confirmation calls
- Configurable risk thresholds per seller
- Quantity offers / cart recovery (separate project, Tier 2 of the competitive roadmap)
