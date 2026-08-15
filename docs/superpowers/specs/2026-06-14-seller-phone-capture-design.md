# Seller Phone Capture (Soft) — Design

**Date:** 2026-06-14
**Goal:** Increase the share of registered sellers who provide a phone number, so the admin sellers list surfaces more callable leads for sales/closing — without adding a hard gate that hurts the signup funnel.

## Problem

The natural seller journey never asks for a phone number:

- **Signup** (`app/signup/page.tsx`) — name + email + password (or Google). No phone.
- **Onboarding wizard** (`app/onboarding/page.tsx`) — store name, slug, color, logo, products. Calls `upsertSeller({ name, email, plan })` with **no phone**.
- The `phone` field exists in the `sellers` schema and in `updateSellerProfile`, but it is **only reachable via Dashboard → Settings**, which most sellers never open.

Result: the admin sellers page (`app/admin/sellers/page.tsx`) shows a Phone column that is `-` for nearly everyone.

## Approach: soft, benefit-framed, two touchpoints

Chosen over a required-field approach to protect the funnel. Phone is asked twice, always optional, always framed as a benefit ("so we can help you / stay in touch").

### 1. Onboarding Step 1 — optional phone field

`app/onboarding/page.tsx`, Step 1 (brand), placed right after the store-name input.

- New state `const [phone, setPhone] = useState('')`.
- `<Input type="tel" inputMode="numeric" dir="ltr" />`, label framed as a benefit (not `required`).
- Light validation: if non-empty, accept 9–10 digits; if blank, skip silently. Never blocks `handleStep1Next`.
- Pass into the existing call: `upsertSeller({ name, email, phone: phone.trim() || undefined, plan: 'basic' })`.

### 2. Dashboard nudge banner — dismissible, inline capture

New component `components/dashboard/PhoneNudgeBanner.tsx`, rendered in the dashboard banner stack in `app/dashboard/page.tsx` (alongside the existing trial/activation banners, lines 94–124).

- **Shown only when** `seller.phone` is empty/falsy **and** not dismissed.
- Inline capture: a single phone `<input>` + Save button that calls the existing `api.sellers.updateSellerProfile` mutation with `{ phone }`. On success the banner disappears (because `seller.phone` is now set). **Does not** route to Settings.
- **Dismissal:** an `×` button sets `localStorage['sitedz-phone-nudge-dismissed'] = '1'`. Once dismissed it stays gone until the user clears storage (no time-based reappearance).
- Styling matches existing banners (`rounded-xl`, soft tinted bg). Use the green `#22B14C` tint so it reads as helpful, not an alert.
- Copy is benefit-framed and trilingual.

### 3. Backend robustness fix

`convex/sellers.ts` → `upsertSeller`, existing-seller branch: change the patch so it **only sets phone when provided**:

```ts
const patch: Record<string, unknown> = { name: args.name, plan: args.plan, updatedAt: now }
if (args.phone !== undefined) patch.phone = args.phone
await ctx.db.patch(existingSeller._id, patch)
```

Prevents a returning seller from wiping a saved number if they ever re-run onboarding. (Convex file changed → `npx convex deploy --yes` before push, per the deployment rule.)

### 4. Admin — surface callable leads (sort + badge)

`app/admin/sellers/page.tsx`, client-side only (no Convex query change needed).

- **Sort:** order the `sellers` array so **callable leads come first**. A callable lead = `seller.phone` present **and** `!seller.isActivated` (registered, reachable, not yet paid — the hottest call targets). Secondary: other sellers-with-phone, then sellers without phone. Within each group keep the existing order (by `createdAt`, newest first as returned).
- **Badge:** in the Phone cell, when a phone is present, render a small green "Lead" badge next to the number (e.g. `bg-green-100 text-green-700`). When absent, keep the existing `-`.
- Sorting is computed with a stable `.slice().sort()` derived from the query result; no mutation of query data.

## Translations

`lib/translations.ts` — add trilingual keys (ar = professional MSA for dashboard/onboarding UI per the landing-copy rule, en, fr):

- `wizard.phoneLabel`, `wizard.phonePlaceholder` (onboarding optional field).
- `dashboard.phoneNudgeText`, `dashboard.phoneNudgeSave`, `dashboard.phoneNudgePlaceholder` (banner).

Arabic uses clean MSA (dashboard/onboarding = product UI), not Darija.

## Files touched

| File | Change |
|---|---|
| `app/onboarding/page.tsx` | Optional phone field in Step 1; pass to `upsertSeller` |
| `convex/sellers.ts` | `upsertSeller` only patches phone when provided |
| `components/dashboard/PhoneNudgeBanner.tsx` | New dismissible inline-capture banner |
| `app/dashboard/page.tsx` | Render `PhoneNudgeBanner` in banner stack |
| `app/admin/sellers/page.tsx` | Sort callable leads first + "Lead" badge |
| `lib/translations.ts` | New ar/en/fr keys |

## Out of scope (YAGNI)

- No required phone field anywhere; no change to signup.
- No phone-format library / strict Algerian validation — permissive only.
- No new admin filter UI beyond sort + badge.
- No SMS/WhatsApp verification of the number.

## Success criteria

- A new seller is offered the phone ask twice (onboarding + persistent-until-filled dashboard nudge).
- Submitting either path writes `seller.phone` and the nudge disappears.
- Admin sellers list shows sellers-with-phone (unactivated) at the top, each tagged "Lead".
- Signup funnel is unchanged (no new required fields).
