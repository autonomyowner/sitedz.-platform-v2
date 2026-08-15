# COD Operations Suite (Phase 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the fake-order shield (DZ phone validation, blacklist + network risk signals) and the confirmation queue (`/dashboard/confirmations`) with one-tap `wa.me` Darija confirmation links.

**Architecture:** Pure helper functions in `lib/` (phone normalization, risk scoring, WhatsApp template) shared by Convex and the frontend. Additive-only schema changes on `orders` + two new tables (`blacklist`, `phoneIntel`). Shield runs inside `createPublicOrder` and fails open. New dashboard page mirrors the existing orders page patterns.

**Tech Stack:** Next.js 15 App Router, Convex, vitest (new — pure-function tests only), Tailwind.

**Spec:** `docs/superpowers/specs/2026-06-11-cod-operations-suite-design.md`

**Environment notes (critical):**
- Windows / PowerShell. Run commands exactly as written.
- `npx convex dev` / `npx convex codegen` do NOT work in this environment. **`npx convex deploy --yes` is the only way to regenerate `convex/_generated` types** — it deploys to PRODUCTION (`colorless-cricket-513`). All schema changes in this plan are additive optional fields, so deploying schema before UI is safe.
- NEVER put `*.test.ts` files under `convex/` — the Convex bundler would try to bundle them and fail on the `vitest` import. All tests go in `tests/` at the repo root.
- Convex functions CAN import from `lib/` (the bundler follows imports anywhere in the project) as long as the imported file is pure TS (no Node/browser APIs). `lib/phone-dz.ts`, `lib/risk-score.ts`, `lib/confirmation-template.ts` must stay pure.

**File map:**

| File | Action | Responsibility |
|---|---|---|
| `package.json` | Modify | vitest devDep + `test` script |
| `lib/phone-dz.ts` | Create | normalize/validate Algerian mobiles |
| `lib/risk-score.ts` | Create | pure risk scorer |
| `lib/confirmation-template.ts` | Create | Darija template + `wa.me` URL builder |
| `tests/phone-dz.test.ts`, `tests/risk-score.test.ts`, `tests/confirmation-template.test.ts` | Create | unit tests |
| `convex/schema.ts` | Modify | orders fields/indexes, `blacklist`, `phoneIntel`, `sellers.confirmationSettings` |
| `convex/confirmations.ts` | Create | queue queries + outcome mutations + blacklist CRUD + settings |
| `convex/publicOrders.ts` | Modify | shield in `createPublicOrder` |
| `components/storefront/CheckoutForm.tsx` | Modify | normalize phone (incl. +213) before submit |
| `lib/translations.ts` | Modify | `confirmations` section (ar/en/fr) |
| `app/dashboard/confirmations/page.tsx` | Create | queue UI (tabs, actions, stats, settings, blacklist) |
| `components/dashboard/Sidebar.tsx`, `components/dashboard/DashboardLayout.tsx` | Modify | nav entry + unconfirmed badge |
| `components/dashboard/DeliveryOrderActions.tsx`, `app/dashboard/orders/page.tsx` | Modify | "unconfirmed" warning before send-to-delivery |

---

### Task 1: Test infrastructure (vitest)

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install vitest**

Run: `npm install --save-dev vitest`
Expected: added to `devDependencies`, exit 0.

- [ ] **Step 2: Add test script**

In `package.json` `"scripts"`, add:

```json
"test": "vitest run"
```

- [ ] **Step 3: Verify the runner works (no tests yet)**

Run: `npx vitest run --passWithNoTests`
Expected: exits 0 with "No test files found".

- [ ] **Step 4: Commit**

```powershell
git add package.json package-lock.json
git commit -m "chore: add vitest for pure-function unit tests"
```

---

### Task 2: Phone normalization — `lib/phone-dz.ts`

**Files:**
- Create: `lib/phone-dz.ts`
- Test: `tests/phone-dz.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `tests/phone-dz.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { normalizeDzPhone, isValidDzMobile, toWhatsAppNumber } from '../lib/phone-dz'

describe('normalizeDzPhone', () => {
  it('accepts plain valid mobiles (05/06/07)', () => {
    expect(normalizeDzPhone('0551234567')).toBe('0551234567')
    expect(normalizeDzPhone('0661234567')).toBe('0661234567')
    expect(normalizeDzPhone('0771234567')).toBe('0771234567')
  })
  it('strips spaces, dashes, dots, parentheses', () => {
    expect(normalizeDzPhone('05 51 23 45 67')).toBe('0551234567')
    expect(normalizeDzPhone('05-51-23-45-67')).toBe('0551234567')
    expect(normalizeDzPhone('(055) 123.45.67')).toBe('0551234567')
  })
  it('normalizes +213 / 00213 / bare 213 prefixes', () => {
    expect(normalizeDzPhone('+213551234567')).toBe('0551234567')
    expect(normalizeDzPhone('00213551234567')).toBe('0551234567')
    expect(normalizeDzPhone('213551234567')).toBe('0551234567')
  })
  it('rejects landlines, short numbers, letters, empty', () => {
    expect(normalizeDzPhone('021123456')).toBeNull()   // landline
    expect(normalizeDzPhone('055123456')).toBeNull()   // 9 digits
    expect(normalizeDzPhone('05512345678')).toBeNull() // 11 digits
    expect(normalizeDzPhone('abc')).toBeNull()
    expect(normalizeDzPhone('')).toBeNull()
  })
})

describe('isValidDzMobile', () => {
  it('mirrors normalizeDzPhone', () => {
    expect(isValidDzMobile('+213 551 23 45 67')).toBe(true)
    expect(isValidDzMobile('0123456789')).toBe(false)
  })
})

describe('toWhatsAppNumber', () => {
  it('converts normalized 0X… to 213X…', () => {
    expect(toWhatsAppNumber('0551234567')).toBe('213551234567')
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run tests/phone-dz.test.ts`
Expected: FAIL — cannot resolve `../lib/phone-dz`.

- [ ] **Step 3: Implement**

Create `lib/phone-dz.ts`:

```typescript
// Algerian mobile phone helpers. Pure TS — imported by both Convex functions
// and client components, so no Node/browser APIs here.

/** Normalize any user-entered Algerian mobile to `0XXXXXXXXX`, or null if invalid. */
export function normalizeDzPhone(raw: string): string | null {
  let s = raw.replace(/[\s.\-()]/g, '')
  if (s.startsWith('+213')) s = '0' + s.slice(4)
  else if (s.startsWith('00213')) s = '0' + s.slice(5)
  else if (s.startsWith('213') && s.length === 12) s = '0' + s.slice(3)
  return /^0[567]\d{8}$/.test(s) ? s : null
}

export function isValidDzMobile(raw: string): boolean {
  return normalizeDzPhone(raw) !== null
}

/** `0551234567` → `213551234567` (wa.me format). Input must already be normalized. */
export function toWhatsAppNumber(normalized: string): string {
  return '213' + normalized.slice(1)
}
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run tests/phone-dz.test.ts`
Expected: PASS (all).

- [ ] **Step 5: Commit**

```powershell
git add lib/phone-dz.ts tests/phone-dz.test.ts
git commit -m "feat: Algerian phone normalization helpers"
```

---

### Task 3: Risk scorer — `lib/risk-score.ts`

**Files:**
- Create: `lib/risk-score.ts`
- Test: `tests/risk-score.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `tests/risk-score.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { computeRiskScore, riskBand, type RiskInput } from '../lib/risk-score'

const base: RiskInput = {
  isBlacklistedBySeller: false,
  recentSameSellerOrders24h: 0,
  pendingSameSellerOrders: 0,
  intel: null,
}

describe('computeRiskScore', () => {
  it('clean phone → 0, not blocked', () => {
    expect(computeRiskScore(base)).toEqual({ score: 0, flags: [], blocked: false })
  })
  it('seller blacklist → 100 + blocked, ignores other signals', () => {
    const r = computeRiskScore({ ...base, isBlacklistedBySeller: true, recentSameSellerOrders24h: 5 })
    expect(r).toEqual({ score: 100, flags: ['blacklisted'], blocked: true })
  })
  it('duplicate within 24h → +30', () => {
    const r = computeRiskScore({ ...base, recentSameSellerOrders24h: 1 })
    expect(r.score).toBe(30)
    expect(r.flags).toEqual(['duplicate_recent'])
    expect(r.blocked).toBe(false)
  })
  it('3+ pending same-seller orders → +30 (same flag, not doubled)', () => {
    const r = computeRiskScore({ ...base, pendingSameSellerOrders: 3 })
    expect(r.score).toBe(30)
    expect(r.flags).toEqual(['duplicate_recent'])
  })
  it('network risk: cancelled+noAnswer >= 3 and > confirmed → +40', () => {
    const r = computeRiskScore({ ...base, intel: { confirmedCount: 1, cancelledCount: 2, noAnswerCount: 1, blacklistedByCount: 0 } })
    expect(r.score).toBe(40)
    expect(r.flags).toEqual(['network_risk'])
  })
  it('no network risk when confirmations dominate', () => {
    const r = computeRiskScore({ ...base, intel: { confirmedCount: 10, cancelledCount: 2, noAnswerCount: 1, blacklistedByCount: 0 } })
    expect(r.score).toBe(0)
  })
  it('blacklisted by 2+ other sellers → +30', () => {
    const r = computeRiskScore({ ...base, intel: { confirmedCount: 0, cancelledCount: 0, noAnswerCount: 0, blacklistedByCount: 2 } })
    expect(r.score).toBe(30)
    expect(r.flags).toEqual(['network_blacklisted'])
  })
  it('signals stack and cap at 100', () => {
    const r = computeRiskScore({
      ...base,
      recentSameSellerOrders24h: 2,
      intel: { confirmedCount: 0, cancelledCount: 5, noAnswerCount: 0, blacklistedByCount: 3 },
    })
    expect(r.score).toBe(100) // 30 + 40 + 30
    expect(r.flags).toEqual(['duplicate_recent', 'network_risk', 'network_blacklisted'])
    expect(r.blocked).toBe(false) // high score flags, only seller blacklist blocks
  })
})

describe('riskBand', () => {
  it('bands per spec', () => {
    expect(riskBand(0)).toBe('none')
    expect(riskBand(29)).toBe('none')
    expect(riskBand(30)).toBe('medium')
    expect(riskBand(69)).toBe('medium')
    expect(riskBand(70)).toBe('high')
    expect(riskBand(100)).toBe('high')
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run tests/risk-score.test.ts`
Expected: FAIL — cannot resolve `../lib/risk-score`.

- [ ] **Step 3: Implement**

Create `lib/risk-score.ts`:

```typescript
// Pure fake-order risk scorer. Inputs are pre-fetched by the caller
// (Convex mutation) so this stays unit-testable.

export interface PhoneIntelSnapshot {
  confirmedCount: number
  cancelledCount: number
  noAnswerCount: number
  blacklistedByCount: number
}

export interface RiskInput {
  isBlacklistedBySeller: boolean
  /** Orders from this phone for this seller in the last 24h (excluding the one being created). */
  recentSameSellerOrders24h: number
  /** Orders from this phone for this seller still awaiting confirmation. */
  pendingSameSellerOrders: number
  intel: PhoneIntelSnapshot | null | undefined
}

export interface RiskResult {
  score: number // 0–100
  flags: string[] // 'blacklisted' | 'duplicate_recent' | 'network_risk' | 'network_blacklisted'
  blocked: boolean
}

export function computeRiskScore(input: RiskInput): RiskResult {
  if (input.isBlacklistedBySeller) {
    return { score: 100, flags: ['blacklisted'], blocked: true }
  }
  let score = 0
  const flags: string[] = []
  if (input.recentSameSellerOrders24h >= 1 || input.pendingSameSellerOrders >= 3) {
    score += 30
    flags.push('duplicate_recent')
  }
  const intel = input.intel
  if (intel) {
    const bad = intel.cancelledCount + intel.noAnswerCount
    if (bad >= 3 && bad > intel.confirmedCount) {
      score += 40
      flags.push('network_risk')
    }
    if (intel.blacklistedByCount >= 2) {
      score += 30
      flags.push('network_blacklisted')
    }
  }
  return { score: Math.min(score, 100), flags, blocked: false }
}

export function riskBand(score: number): 'high' | 'medium' | 'none' {
  if (score >= 70) return 'high'
  if (score >= 30) return 'medium'
  return 'none'
}
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run tests/risk-score.test.ts`
Expected: PASS (all).

- [ ] **Step 5: Commit**

```powershell
git add lib/risk-score.ts tests/risk-score.test.ts
git commit -m "feat: pure fake-order risk scorer"
```

---

### Task 4: WhatsApp template — `lib/confirmation-template.ts`

**Files:**
- Create: `lib/confirmation-template.ts`
- Test: `tests/confirmation-template.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `tests/confirmation-template.test.ts`:

```typescript
import { describe, it, expect } from 'vitest'
import { DEFAULT_CONFIRMATION_TEMPLATE, fillTemplate, buildWhatsAppUrl } from '../lib/confirmation-template'

describe('fillTemplate', () => {
  it('replaces all known placeholders', () => {
    const out = fillTemplate('سلام {name}، {product} بـ {amount} دج لـ {wilaya} من {boutique}', {
      name: 'كريم', boutique: 'بوتيك أمل', product: 'سروال', amount: '2500', wilaya: 'الجزائر',
    })
    expect(out).toBe('سلام كريم، سروال بـ 2500 دج لـ الجزائر من بوتيك أمل')
  })
  it('leaves unknown placeholders empty', () => {
    expect(fillTemplate('{name}{unknown}', { name: 'a', boutique: '', product: '', amount: '', wilaya: '' })).toBe('a{unknown}')
  })
  it('default template contains all placeholders', () => {
    for (const k of ['{name}', '{boutique}', '{product}', '{amount}', '{wilaya}']) {
      expect(DEFAULT_CONFIRMATION_TEMPLATE).toContain(k)
    }
  })
})

describe('buildWhatsAppUrl', () => {
  it('builds wa.me URL with encoded text', () => {
    const url = buildWhatsAppUrl('0551234567', 'سلام ✅')
    expect(url).toBe(`https://wa.me/213551234567?text=${encodeURIComponent('سلام ✅')}`)
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run tests/confirmation-template.test.ts`
Expected: FAIL — cannot resolve `../lib/confirmation-template`.

- [ ] **Step 3: Implement**

Create `lib/confirmation-template.ts`:

```typescript
import { toWhatsAppNumber } from './phone-dz'

// Customer-facing message: 100% Algerian Darija per sitedz-tone-dz.md.
export const DEFAULT_CONFIRMATION_TEMPLATE = `سلام {name}، معاك {boutique} 🌟
وصلتنا الكوموند تاعك: {product} بـ {amount} دج، ليفريزون لـ {wilaya}.
باش نأكدو الكوموند، جاوبنا هنا: أكد ✅ ولا ألغي ❌
يعطيك الصحة 🙏`

export interface TemplateVars {
  name: string
  boutique: string
  product: string
  amount: string
  wilaya: string
}

export function fillTemplate(template: string, vars: TemplateVars): string {
  return template.replace(/\{(name|boutique|product|amount|wilaya)\}/g, (_, key: keyof TemplateVars) => vars[key] ?? '')
}

/** phone: normalized `0XXXXXXXXX` form. */
export function buildWhatsAppUrl(phone: string, message: string): string {
  return `https://wa.me/${toWhatsAppNumber(phone)}?text=${encodeURIComponent(message)}`
}
```

- [ ] **Step 4: Run all tests**

Run: `npm test`
Expected: PASS — 3 test files.

- [ ] **Step 5: Commit**

```powershell
git add lib/confirmation-template.ts tests/confirmation-template.test.ts
git commit -m "feat: Darija WhatsApp confirmation template + wa.me builder"
```

---

### Task 5: Schema changes + type regeneration

**Files:**
- Modify: `convex/schema.ts`

- [ ] **Step 1: Add fields to the `orders` table**

In `convex/schema.ts`, inside `orders: defineTable({...})`, after the legacy Yalidine fields (after `yalidineSubmittedAt` at ~line 116, before `createdAt`), add:

```typescript
    // COD Operations Suite — fake-order shield + confirmation workflow
    riskScore: v.optional(v.number()),          // 0–100
    riskFlags: v.optional(v.array(v.string())), // see lib/risk-score.ts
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

- [ ] **Step 2: Add the two new indexes on `orders`**

On the `orders` table's index chain (after `.index("by_delivery_tracking", ["deliveryTracking"])`), add:

```typescript
    .index("by_seller_confirmation", ["sellerId", "confirmationStatus"])
    .index("by_seller_phone", ["sellerId", "customerPhone"]),
```

(Move the trailing comma so the chain stays valid.)

- [ ] **Step 3: Add `confirmationSettings` to `sellers`**

Inside `sellers: defineTable({...})`, after `referralCount` (~line 43), add:

```typescript
    confirmationSettings: v.optional(v.object({
      enabled: v.boolean(),
      whatsappTemplate: v.optional(v.string()),
    })),
```

- [ ] **Step 4: Add the `blacklist` and `phoneIntel` tables**

After the `orders` table definition (top level of the schema), add:

```typescript
  // COD shield: per-seller blocked phones
  blacklist: defineTable({
    sellerId: v.id("sellers"),
    phone: v.string(),            // normalized 0XXXXXXXXX
    reason: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_seller_phone", ["sellerId", "phone"])
    .index("by_seller", ["sellerId"])
    .index("by_phone", ["phone"]),

  // COD shield: platform-wide per-phone aggregates (never exposed raw to sellers)
  phoneIntel: defineTable({
    phone: v.string(),
    totalOrders: v.number(),
    confirmedCount: v.number(),
    cancelledCount: v.number(),
    noAnswerCount: v.number(),
    blacklistedByCount: v.number(),
    lastOrderAt: v.number(),
    updatedAt: v.number(),
  }).index("by_phone", ["phone"]),
```

- [ ] **Step 5: Deploy to regenerate types**

Run: `npx convex deploy --yes`
Expected: succeeds; `convex/_generated/` now includes `blacklist` and `phoneIntel` types. (Additive optional fields — safe on production.)

- [ ] **Step 6: Commit**

```powershell
git add convex/schema.ts convex/_generated
git commit -m "feat: schema for COD suite (risk fields, confirmation workflow, blacklist, phoneIntel)"
```

---

### Task 6: Confirmation queue backend — `convex/confirmations.ts`

**Files:**
- Create: `convex/confirmations.ts`

- [ ] **Step 1: Create the file with helpers + queries**

Create `convex/confirmations.ts`:

```typescript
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
    const count = async (status: Doc<"orders">["confirmationStatus"]) =>
      (
        await ctx.db
          .query("orders")
          .withIndex("by_seller_confirmation", (q) =>
            q.eq("sellerId", seller._id).eq("confirmationStatus", status)
          )
          .collect()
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
          .collect(),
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
    await ctx.db.patch(args.orderId, {
      confirmationStatus: "cancelled_by_customer",
      status: "cancelled",
      lastConfirmationAt: Date.now(),
      updatedAt: Date.now(),
    });
    if (order.status !== "cancelled") {
      await applyStockDelta(ctx, order.productId, order.quantity); // restock
    }
    await bumpIntel(ctx, normalizeDzPhone(order.customerPhone || ""), "cancelledCount", 1);
  },
});

export const blacklistFromOrder = mutation({
  args: { orderId: v.id("orders"), reason: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const seller = await requireSeller(ctx);
    const order = await getOwnedOrder(ctx, args.orderId, seller._id);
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

    const wasBlockedOrCancelled =
      order.confirmationStatus === "blocked" || order.status === "cancelled";
    await ctx.db.patch(args.orderId, {
      confirmationStatus: "blocked",
      updatedAt: Date.now(),
    });
    // The order will never ship — return its stock (creation decremented it).
    if (!wasBlockedOrCancelled) {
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
```

Note: `blacklistFromOrder` restocks the order (it was decremented at creation and will never ship) — same reasoning as cancel. `unblockOrder` re-decrements with an availability check, per spec §6.

- [ ] **Step 2: Deploy to typecheck + push functions**

Run: `npx convex deploy --yes`
Expected: succeeds, `confirmations` module listed. (No UI calls these yet — inert in production.)

- [ ] **Step 3: Commit**

```powershell
git add convex/confirmations.ts convex/_generated
git commit -m "feat: confirmation queue backend (outcomes, blacklist, phoneIntel, settings)"
```

---

### Task 7: Fake-order shield in `createPublicOrder`

**Files:**
- Modify: `convex/publicOrders.ts` (handler at ~lines 117–247)
- Modify: `components/storefront/CheckoutForm.tsx` (~lines 124–127, 147)

- [ ] **Step 1: Add imports to `convex/publicOrders.ts`**

At the top of the file, add:

```typescript
import { normalizeDzPhone } from "../lib/phone-dz";
import { computeRiskScore, type RiskResult } from "../lib/risk-score";
import { bumpIntel } from "./confirmations";
```

- [ ] **Step 2: Validate + normalize the phone**

In `createPublicOrder`'s handler, replace the line `if (!args.customerPhone.trim()) throw new Error("Customer phone is required");` (~line 120) with:

```typescript
    if (!args.customerPhone.trim()) throw new Error("Customer phone is required");
    const normalizedPhone = normalizeDzPhone(args.customerPhone);
    if (!normalizedPhone) throw new Error("INVALID_PHONE");
```

- [ ] **Step 3: Compute risk after the storefront lookup**

After the `if (!storefront || !storefront.isPublished) { throw... }` block (~line 136), add:

```typescript
    // --- Fake-order shield (fails open: an error here must never break checkout) ---
    let risk: RiskResult = { score: 0, flags: [], blocked: false };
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
          .collect(),
      ]);
      risk = computeRiskScore({
        isBlacklistedBySeller: !!blacklistEntry,
        recentSameSellerOrders24h: samePhoneOrders.filter((o) => o.createdAt > dayAgo).length,
        pendingSameSellerOrders: samePhoneOrders.filter(
          (o) => o.confirmationStatus === "unconfirmed" || o.confirmationStatus === "callback"
        ).length,
        intel,
      });
    } catch (e) {
      console.error("risk scoring failed (failing open)", e);
    }
    const seller = await ctx.db.get(storefront.sellerId);
    const confirmationEnabled = seller?.confirmationSettings?.enabled !== false;
```

- [ ] **Step 4: Stamp shield fields on the inserted order**

In the `ctx.db.insert("orders", {...})` call (~line 162), change `customerPhone: args.customerPhone,` to `customerPhone: normalizedPhone,` and add after `fulfillmentStatus: ...`:

```typescript
        riskScore: risk.score,
        riskFlags: risk.flags,
        confirmationStatus: risk.blocked
          ? ("blocked" as const)
          : confirmationEnabled
            ? ("unconfirmed" as const)
            : undefined,
```

- [ ] **Step 5: Skip stock decrement for blocked orders**

Wrap the existing stock-update block (the `const newStock = product.stock - item.quantity;` through the `await ctx.db.patch(item.productId, {...});` at ~lines 194–206) in:

```typescript
      if (!risk.blocked) {
        // ...existing stock decrement + status recompute, unchanged...
      }
```

- [ ] **Step 6: Skip notifications for blocked orders + record intel**

Wrap the three `ctx.scheduler.runAfter(0, internal.notifications...)` calls (~lines 216–244) in a single `if (!risk.blocked) { ... }` block. Then, immediately before the final `return`, add:

```typescript
    await bumpIntel(ctx, normalizedPhone, "totalOrders", 1);
```

- [ ] **Step 7: Use the shared normalizer in CheckoutForm**

In `components/storefront/CheckoutForm.tsx`:

Add import:

```typescript
import { normalizeDzPhone } from '@/lib/phone-dz'
```

Replace the validation block at ~lines 124–127:

```typescript
    // Algerian mobile validation incl. +213/00213 normalization
    const normalizedPhone = normalizeDzPhone(customerPhone);
    if (!normalizedPhone) {
      setError(localText(language, { ar: 'رقم الهاتف غير صالح (يجب أن يبدأ بـ 05/06/07 ويتكون من 10 أرقام)', en: 'Invalid phone number (must start with 05/06/07 and be 10 digits)', fr: 'Numero de telephone invalide (doit commencer par 05/06/07 et contenir 10 chiffres)' }));
      return;
    }
```

At ~line 147 change `customerPhone,` (the mutation arg) to `customerPhone: normalizedPhone,`. Leave the line-455 border-color check as is (cosmetic only). If line ~162 (`phone: customerPhone`) feeds Meta conversions, change it to `phone: normalizedPhone` too.

- [ ] **Step 8: Deploy + run tests**

Run: `npx convex deploy --yes` then `npm test`
Expected: both succeed.

- [ ] **Step 9: Commit**

```powershell
git add convex/publicOrders.ts components/storefront/CheckoutForm.tsx convex/_generated
git commit -m "feat: fake-order shield in createPublicOrder (validation, risk score, blocked orders)"
```

---

### Task 8: Translations — `t.confirmations`

**Files:**
- Modify: `lib/translations.ts`

- [ ] **Step 1: Add the section type**

`lib/translations.ts` defines a `Translation` interface/type and three language objects (`ar`, `en`, `fr`). Add a `confirmations` member to the type (make it non-optional; all three languages get it):

```typescript
  confirmations: {
    nav: string
    title: string
    subtitle: string
    tabToConfirm: string
    tabCallbacks: string
    tabConfirmed: string
    tabCancelled: string
    tabBlocked: string
    confirm: string
    noAnswer: string
    customerCancelled: string
    addBlacklist: string
    unblock: string
    whatsapp: string
    call: string
    riskHigh: string
    riskMedium: string
    attempts: string
    confirmationRate: string
    pendingCount: string
    blockedThisMonth: string
    empty: string
    settingsTitle: string
    enableWorkflow: string
    templateLabel: string
    templateHint: string
    save: string
    saved: string
    blacklistTitle: string
    blacklistEmpty: string
    remove: string
    unconfirmedWarning: string
    callbackDue: string
  }
```

- [ ] **Step 2: Add the Arabic strings** (dashboard tool-page tone — light Darija is OK per project rules)

```typescript
  confirmations: {
    nav: 'تأكيد الطلبيات',
    title: 'تأكيد الطلبيات',
    subtitle: 'أكّد الكوموندات قبل الإرسال وقلّل الروتور',
    tabToConfirm: 'للتأكيد',
    tabCallbacks: 'معاودة الاتصال',
    tabConfirmed: 'مؤكدة',
    tabCancelled: 'ملغية',
    tabBlocked: 'محظورة',
    confirm: 'تأكيد ✅',
    noAnswer: 'ما جاوبش 📵',
    customerCancelled: 'لغى الطلب ❌',
    addBlacklist: 'حظر الرقم 🚫',
    unblock: 'إرجاع الطلبية',
    whatsapp: 'واتساب',
    call: 'اتصال',
    riskHigh: 'خطر عالي',
    riskMedium: 'خطر متوسط',
    attempts: 'محاولات',
    confirmationRate: 'نسبة التأكيد',
    pendingCount: 'في الانتظار',
    blockedThisMonth: 'محظورة هذا الشهر',
    empty: 'ما كاين حتى طلبية هنا',
    settingsTitle: 'إعدادات التأكيد',
    enableWorkflow: 'تفعيل نظام التأكيد للطلبيات الجديدة',
    templateLabel: 'رسالة الواتساب',
    templateHint: 'المتغيرات المتاحة: {name} {boutique} {product} {amount} {wilaya}',
    save: 'حفظ',
    saved: 'تم الحفظ ✓',
    blacklistTitle: 'القائمة السوداء',
    blacklistEmpty: 'القائمة السوداء فارغة',
    remove: 'حذف',
    unconfirmedWarning: 'الطلبية مازال ما تأكدتش — أكّدها قبل الإرسال للتوصيل',
    callbackDue: 'حان وقت المعاودة',
  },
```

- [ ] **Step 3: Add the English strings**

```typescript
  confirmations: {
    nav: 'Confirmations',
    title: 'Order Confirmations',
    subtitle: 'Confirm orders before shipping to cut your return rate',
    tabToConfirm: 'To confirm',
    tabCallbacks: 'Callbacks',
    tabConfirmed: 'Confirmed',
    tabCancelled: 'Cancelled',
    tabBlocked: 'Blocked',
    confirm: 'Confirm ✅',
    noAnswer: 'No answer 📵',
    customerCancelled: 'Customer cancelled ❌',
    addBlacklist: 'Blacklist 🚫',
    unblock: 'Restore order',
    whatsapp: 'WhatsApp',
    call: 'Call',
    riskHigh: 'High risk',
    riskMedium: 'Medium risk',
    attempts: 'attempts',
    confirmationRate: 'Confirmation rate',
    pendingCount: 'Pending',
    blockedThisMonth: 'Blocked this month',
    empty: 'No orders here',
    settingsTitle: 'Confirmation settings',
    enableWorkflow: 'Enable confirmation workflow for new orders',
    templateLabel: 'WhatsApp message',
    templateHint: 'Available variables: {name} {boutique} {product} {amount} {wilaya}',
    save: 'Save',
    saved: 'Saved ✓',
    blacklistTitle: 'Blacklist',
    blacklistEmpty: 'Blacklist is empty',
    remove: 'Remove',
    unconfirmedWarning: 'Order not confirmed yet — confirm it before sending to delivery',
    callbackDue: 'Callback due',
  },
```

- [ ] **Step 4: Add the French strings**

```typescript
  confirmations: {
    nav: 'Confirmations',
    title: 'Confirmation des commandes',
    subtitle: 'Confirmez les commandes avant expedition pour reduire les retours',
    tabToConfirm: 'A confirmer',
    tabCallbacks: 'A rappeler',
    tabConfirmed: 'Confirmees',
    tabCancelled: 'Annulees',
    tabBlocked: 'Bloquees',
    confirm: 'Confirmer ✅',
    noAnswer: 'Pas de reponse 📵',
    customerCancelled: 'Client a annule ❌',
    addBlacklist: 'Bloquer le numero 🚫',
    unblock: 'Restaurer la commande',
    whatsapp: 'WhatsApp',
    call: 'Appeler',
    riskHigh: 'Risque eleve',
    riskMedium: 'Risque moyen',
    attempts: 'tentatives',
    confirmationRate: 'Taux de confirmation',
    pendingCount: 'En attente',
    blockedThisMonth: 'Bloquees ce mois',
    empty: 'Aucune commande ici',
    settingsTitle: 'Parametres de confirmation',
    enableWorkflow: 'Activer la confirmation pour les nouvelles commandes',
    templateLabel: 'Message WhatsApp',
    templateHint: 'Variables disponibles : {name} {boutique} {product} {amount} {wilaya}',
    save: 'Enregistrer',
    saved: 'Enregistre ✓',
    blacklistTitle: 'Liste noire',
    blacklistEmpty: 'Liste noire vide',
    remove: 'Supprimer',
    unconfirmedWarning: 'Commande non confirmee — confirmez-la avant envoi en livraison',
    callbackDue: 'Rappel a faire',
  },
```

(Match the file's existing accent convention — if other French strings use accents, use accented forms.)

- [ ] **Step 5: Typecheck via lint**

Run: `npm run lint`
Expected: passes (or only pre-existing warnings).

- [ ] **Step 6: Commit**

```powershell
git add lib/translations.ts
git commit -m "feat: trilingual strings for confirmation queue"
```

---

### Task 9: Confirmation queue page — `/dashboard/confirmations`

**Files:**
- Create: `app/dashboard/confirmations/page.tsx`

- [ ] **Step 1: Create the page**

Follow the structure of `app/dashboard/orders/page.tsx` (auth guard, `DashboardLayout`, loading states). Create `app/dashboard/confirmations/page.tsx`:

```tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import { useLanguage } from '@/lib/LanguageContext'
import { useCurrentSeller } from '@/hooks/useCurrentSeller'
import DashboardLayout from '@/components/dashboard/DashboardLayout'
import Badge from '@/components/ui/Badge'
import { riskBand } from '@/lib/risk-score'
import { DEFAULT_CONFIRMATION_TEMPLATE, fillTemplate, buildWhatsAppUrl } from '@/lib/confirmation-template'

type Tab = 'unconfirmed' | 'callbacks' | 'confirmed' | 'cancelled' | 'blocked'

export default function ConfirmationsPage() {
  const router = useRouter()
  const { t, language } = useLanguage()
  const { seller, isLoading, isAuthenticated } = useCurrentSeller()
  const [tab, setTab] = useState<Tab>('unconfirmed')
  const orders = useQuery(api.confirmations.getConfirmationQueue, { tab })
  const stats = useQuery(api.confirmations.getConfirmationStats)
  const blacklist = useQuery(api.confirmations.getBlacklist)
  const storefront = useQuery(api.storefronts.getMyStorefront)

  const recordConfirmation = useMutation(api.confirmations.recordConfirmation)
  const recordNoAnswer = useMutation(api.confirmations.recordNoAnswer)
  const recordCustomerCancelled = useMutation(api.confirmations.recordCustomerCancelled)
  const blacklistFromOrder = useMutation(api.confirmations.blacklistFromOrder)
  const removeFromBlacklist = useMutation(api.confirmations.removeFromBlacklist)
  const unblockOrder = useMutation(api.confirmations.unblockOrder)
  const updateSettings = useMutation(api.confirmations.updateConfirmationSettings)

  const [busy, setBusy] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)
  const [template, setTemplate] = useState('')
  const [enabled, setEnabled] = useState(true)
  const [savedFlash, setSavedFlash] = useState(false)

  useEffect(() => {
    if (seller) {
      setEnabled(seller.confirmationSettings?.enabled !== false)
      setTemplate(seller.confirmationSettings?.whatsappTemplate || DEFAULT_CONFIRMATION_TEMPLATE)
    }
  }, [seller])

  useEffect(() => {
    if (!isLoading && !isAuthenticated) window.location.href = '/login'
  }, [isLoading, isAuthenticated])

  if (isLoading || seller === undefined) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">{t.dashboard.loading}</div>
      </div>
    )
  }
  if (seller === null && isAuthenticated) {
    router.push('/onboarding')
    return null
  }

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key)
    try { await fn() } catch (e) { console.error(e); alert(e instanceof Error ? e.message : 'Error') }
    setBusy(null)
  }

  const waUrl = (o: NonNullable<typeof orders>[number]) => {
    if (!o.customerPhone) return null
    const msg = fillTemplate(template || DEFAULT_CONFIRMATION_TEMPLATE, {
      name: o.customerName,
      boutique: storefront?.boutiqueName || 'sitedz',
      product: o.productName,
      amount: String(o.amount),
      wilaya: o.wilaya,
    })
    try { return buildWhatsAppUrl(o.customerPhone, msg) } catch { return null }
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'unconfirmed', label: t.confirmations.tabToConfirm },
    { key: 'callbacks', label: t.confirmations.tabCallbacks },
    { key: 'confirmed', label: t.confirmations.tabConfirmed },
    { key: 'cancelled', label: t.confirmations.tabCancelled },
    { key: 'blocked', label: t.confirmations.tabBlocked },
  ]

  return (
    <DashboardLayout seller={seller}>
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{t.confirmations.title}</h1>
            <p className="text-sm text-slate-500 mt-1">{t.confirmations.subtitle}</p>
          </div>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="px-4 py-2 text-sm rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
          >
            ⚙️ {t.confirmations.settingsTitle}
          </button>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-sm text-slate-500">{t.confirmations.confirmationRate}</div>
            <div className="text-2xl font-bold text-[#0054A6]">
              {stats?.confirmationRate != null ? `${stats.confirmationRate}%` : '—'}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-sm text-slate-500">{t.confirmations.pendingCount}</div>
            <div className="text-2xl font-bold text-[#F7941D]">{stats?.pending ?? '—'}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-sm text-slate-500">{t.confirmations.blockedThisMonth}</div>
            <div className="text-2xl font-bold text-red-600">{stats?.blockedThisMonth ?? '—'}</div>
          </div>
        </div>

        {/* Settings card */}
        {showSettings && (
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="w-4 h-4" />
              <span className="text-sm text-slate-700">{t.confirmations.enableWorkflow}</span>
            </label>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t.confirmations.templateLabel}</label>
              <textarea
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                rows={4}
                dir="rtl"
                className="w-full rounded-lg border border-slate-200 p-3 text-sm"
              />
              <p className="text-xs text-slate-400 mt-1" dir="ltr">{t.confirmations.templateHint}</p>
            </div>
            <button
              onClick={() =>
                run('settings', async () => {
                  await updateSettings({ enabled, whatsappTemplate: template === DEFAULT_CONFIRMATION_TEMPLATE ? undefined : template })
                  setSavedFlash(true)
                  setTimeout(() => setSavedFlash(false), 2000)
                })
              }
              disabled={busy === 'settings'}
              className="px-4 py-2 text-sm rounded-lg bg-[#0054A6] text-white hover:opacity-90 disabled:opacity-50"
            >
              {savedFlash ? t.confirmations.saved : t.confirmations.save}
            </button>

            {/* Blacklist management */}
            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-sm font-semibold text-slate-700 mb-2">{t.confirmations.blacklistTitle}</h3>
              {!blacklist || blacklist.length === 0 ? (
                <p className="text-sm text-slate-400">{t.confirmations.blacklistEmpty}</p>
              ) : (
                <ul className="space-y-2">
                  {blacklist.map((b) => (
                    <li key={b._id} className="flex items-center justify-between text-sm bg-slate-50 rounded-lg px-3 py-2">
                      <span dir="ltr" className="font-mono">{b.phone}</span>
                      <button
                        onClick={() => run(b._id, () => removeFromBlacklist({ blacklistId: b._id }))}
                        disabled={busy === b._id}
                        className="text-red-600 hover:underline disabled:opacity-50"
                      >
                        {t.confirmations.remove}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-4 py-2 text-sm rounded-full whitespace-nowrap border ${
                tab === key ? 'bg-[#0054A6] text-white border-[#0054A6]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Queue */}
        {!orders || orders.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
            {t.confirmations.empty}
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((o) => {
              const band = riskBand(o.riskScore || 0)
              const wa = waUrl(o)
              const callbackDue = o.confirmationStatus === 'callback' && (o.callbackAt || 0) <= Date.now()
              return (
                <div key={o._id} className="bg-white rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-slate-900">{o.customerName}</span>
                        <span dir="ltr" className="text-sm font-mono text-slate-500">{o.customerPhone}</span>
                        {band === 'high' && <Badge variant="error">{t.confirmations.riskHigh}</Badge>}
                        {band === 'medium' && <Badge variant="warning">{t.confirmations.riskMedium}</Badge>}
                        {callbackDue && <Badge variant="warning">{t.confirmations.callbackDue}</Badge>}
                      </div>
                      <div className="text-sm text-slate-500 mt-1">
                        {o.productName} × {o.quantity} — {o.amount.toLocaleString()} DZD — {o.wilaya}
                        {(o.confirmationAttempts || 0) > 0 && (
                          <span className="ms-2 text-slate-400">({o.confirmationAttempts} {t.confirmations.attempts})</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {(tab === 'unconfirmed' || tab === 'callbacks') && (
                        <>
                          {wa && (
                            <a href={wa} target="_blank" rel="noopener noreferrer"
                               className="px-3 py-1.5 text-sm rounded-lg bg-[#22B14C] text-white hover:opacity-90">
                              💬 {t.confirmations.whatsapp}
                            </a>
                          )}
                          {o.customerPhone && (
                            <a href={`tel:${o.customerPhone}`}
                               className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 hover:bg-slate-50">
                              📞 {t.confirmations.call}
                            </a>
                          )}
                          <button onClick={() => run(o._id + 'c', () => recordConfirmation({ orderId: o._id }))}
                                  disabled={busy === o._id + 'c'}
                                  className="px-3 py-1.5 text-sm rounded-lg bg-[#0054A6] text-white hover:opacity-90 disabled:opacity-50">
                            {t.confirmations.confirm}
                          </button>
                          <button onClick={() => run(o._id + 'n', () => recordNoAnswer({ orderId: o._id }))}
                                  disabled={busy === o._id + 'n'}
                                  className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50">
                            {t.confirmations.noAnswer}
                          </button>
                          <button onClick={() => run(o._id + 'x', () => recordCustomerCancelled({ orderId: o._id }))}
                                  disabled={busy === o._id + 'x'}
                                  className="px-3 py-1.5 text-sm rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50">
                            {t.confirmations.customerCancelled}
                          </button>
                          <button onClick={() => run(o._id + 'b', () => blacklistFromOrder({ orderId: o._id }))}
                                  disabled={busy === o._id + 'b'}
                                  className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50">
                            {t.confirmations.addBlacklist}
                          </button>
                        </>
                      )}
                      {tab === 'blocked' && (
                        <button onClick={() => run(o._id + 'u', () => unblockOrder({ orderId: o._id }))}
                                disabled={busy === o._id + 'u'}
                                className="px-3 py-1.5 text-sm rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50">
                          {t.confirmations.unblock}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
```

Notes for the implementer:
- `api.storefronts.getMyStorefront` is verified to exist (`convex/storefronts.ts:6`). It's only used for `boutiqueName` — falls back to `'sitedz'` when the seller has no storefront.
- Verify `Badge`'s `variant` prop accepts `'error'`/`'warning'` (see usage in `app/dashboard/orders/page.tsx:73-80`).
- Check how `DashboardLayout` receives the seller in other pages and match it.

- [ ] **Step 2: Manual smoke test**

Run: `npm run dev` — visit `http://localhost:3000/dashboard/confirmations`.
Expected: page renders, tabs switch, settings card opens, stats show. (Note: local dev uses the dev Convex deployment, which now lacks the new functions — if queries fail locally, this is expected; the authoritative check is the build in the final task. Optional: `npx convex deploy --yes` only pushes to prod, so for full local testing point `.env.local` at prod temporarily or verify after production deploy.)

- [ ] **Step 3: Commit**

```powershell
git add app/dashboard/confirmations/page.tsx
git commit -m "feat: confirmation queue dashboard page"
```

---

### Task 10: Navigation entry + unconfirmed badge

**Files:**
- Modify: `components/dashboard/Sidebar.tsx` (navItems at ~line 20)
- Modify: `components/dashboard/DashboardLayout.tsx` (navItems at ~line 58)

- [ ] **Step 1: Sidebar**

In `components/dashboard/Sidebar.tsx`:

Add imports if missing: `useQuery` from `'convex/react'`, `api` from `'@/convex/_generated/api'`.

Inside the component, add:

```typescript
  const unconfirmedCount = useQuery(api.confirmations.getUnconfirmedCount) ?? 0
```

Add the nav entry right after the orders line (`{ label: t.dashboard.ordersNav, href: '/dashboard/orders' },`):

```typescript
    { label: t.confirmations.nav, href: '/dashboard/confirmations', badge: unconfirmedCount },
```

Then in the JSX where nav items render, show the badge when present (adapt to the existing item markup — place the span after the label):

```tsx
{item.badge != null && item.badge > 0 && (
  <span className="ms-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#F7941D] text-white text-xs font-bold">
    {item.badge}
  </span>
)}
```

If `navItems` has an inferred type, widen it: `const navItems: { label: string; href: string; badge?: number }[] = [...]`.

- [ ] **Step 2: DashboardLayout**

Apply the same three edits (import, `unconfirmedCount`, nav entry + badge render) to `components/dashboard/DashboardLayout.tsx`'s navItems (~line 58).

- [ ] **Step 3: Verify**

Run: `npm run dev` — both desktop sidebar and mobile nav show "تأكيد الطلبيات" linking to `/dashboard/confirmations`.

- [ ] **Step 4: Commit**

```powershell
git add components/dashboard/Sidebar.tsx components/dashboard/DashboardLayout.tsx
git commit -m "feat: confirmations nav entry with pending-count badge"
```

---

### Task 11: Unconfirmed warning on send-to-delivery

**Files:**
- Modify: `components/dashboard/DeliveryOrderActions.tsx` (props at lines 9–19)
- Modify: `app/dashboard/orders/page.tsx` (where `<DeliveryOrderActions ...>` is rendered)

- [ ] **Step 1: Add the prop + warning**

In `components/dashboard/DeliveryOrderActions.tsx`, add to `DeliveryOrderActionsProps`:

```typescript
  confirmationStatus?: string
```

Destructure it in the component signature. Then, immediately above the send-to-delivery button in the returned JSX, render:

```tsx
{(confirmationStatus === 'unconfirmed' || confirmationStatus === 'callback') && (
  <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-md px-2 py-1 mb-1">
    ⚠️ {t.confirmations.unconfirmedWarning}
  </p>
)}
```

(The component already has `const { t } = useLanguage()` at line 31.)

- [ ] **Step 2: Pass the prop**

In `app/dashboard/orders/page.tsx`, find the `<DeliveryOrderActions` usage and add:

```tsx
confirmationStatus={order.confirmationStatus}
```

- [ ] **Step 3: Verify + commit**

Run: `npm run lint`
Expected: clean.

```powershell
git add components/dashboard/DeliveryOrderActions.tsx app/dashboard/orders/page.tsx
git commit -m "feat: warn before sending unconfirmed orders to delivery"
```

---

### Task 12: Final verification + deploy

- [ ] **Step 1: Full test suite**

Run: `npm test`
Expected: all pass.

- [ ] **Step 2: Lint**

Run: `npm run lint`
Expected: clean (or only pre-existing warnings).

- [ ] **Step 3: Production build (Windows memory flag)**

Run: `set NODE_OPTIONS=--max-old-space-size=4096 && npm run build`
Expected: build succeeds.

- [ ] **Step 4: Deploy per CLAUDE.md rule** (Convex first — `convex/` files changed)

```powershell
npx convex deploy --yes
git push origin main
```

GitHub Actions deploys the frontend (CI has correct production env vars; `.env.local` does not affect it).

- [ ] **Step 5: Production smoke test**

1. Place a storefront order on a real store with phone `+213 5XX XX XX XX` → order appears in `/dashboard/confirmations` "To confirm", phone stored as `05XXXXXXXX`.
2. Place an order with phone `0123456789` → checkout shows the invalid-phone error.
3. Walk one order through: WhatsApp link opens with filled Darija text → Confirm → order moves to Confirmed and order status becomes `processing`.
4. Blacklist a test order's phone → place another order with that phone → it lands in Blocked, stock unchanged, no notification received.
5. Unblock it → returns to "To confirm", stock decremented.

---

## Deviations from spec (intentional, minor)

1. **Template + blacklist UI live on the confirmations page** (settings card) instead of Dashboard > Settings — one page owns the whole workflow. Spec allowed either for blacklist; template placement is the only true deviation.
2. **`blacklistFromOrder` restocks the order** — the spec only defined restock for cancel; blacklisting an already-created order means it never ships, so its creation-time stock decrement is returned (symmetric with `unblockOrder`'s re-decrement).
3. **Helpers live in `lib/` not `convex/lib/`** — test files must not live under `convex/`, and `lib/` is importable from both sides.
