# Mobile App — Products Management + Production APK

**Date:** 2026-06-02
**App:** `sitedz-mobile-v2` (Expo / React Native, expo-router, Convex, better-auth JWT)

## Goal

Add full **product management** to the existing sitedz seller mobile app so sellers can
receive orders (already built) *and* add/edit/manage products with photos from their phone.
Ship a polished, production-ready Android APK downloadable from a public link
(`https://www.sitedz.com/get-app`).

## Current state (already built, no change)

- Auth (email + Google), Home dashboard, Orders list + detail with status updates, Settings.
- AR/EN/FR + RTL via i18next.
- **Money sound notifications already work end-to-end**: `convex/notifications.ts` sends
  `sound: "soundofmoney.mp3"` on every real order; Android channel `orders-v2` configured;
  test button in Settings. No change needed — verify only.
- Backend `convex/products.ts` already has full CRUD: `getProducts`, `getProduct`,
  `createProduct`, `updateProduct`, `updateStock`, `deleteProduct`,
  `updateStorefrontVisibility`. `convex/categories.ts:getCategories` exists.

## What we build

### 1. Image upload path (decision)

Reuse the existing web route `app/api/upload/route.ts` instead of a new Convex action,
because the R2 secret is a Workers secret not present in Convex env (and unreadable from
Workers). Teach the route to accept **either** the existing browser-cookie auth **or**
`Authorization: Bearer <convexJwt>`, validated by calling Convex
`sellers.getCurrentSellerProfile` with that JWT (lazy `ConvexHttpClient`, Workers-safe).
React Native fetch has no CORS constraint, so no preflight config needed.

Upload flow on mobile: pick/shoot photo (`expo-image-picker`) → `POST /api/upload`
(Bearer JWT) → receive `{ uploadUrl, key, publicUrl }` → `PUT` bytes to `uploadUrl` →
store `key` in `imageKeys`.

### 2. Mobile client layer (`lib/convex.ts`, `lib/r2.ts`)

- Extend `api` map: `products.*` (all CRUD) + `categories.getCategories`.
- Add `convexAction()` helper (parallels `convexQuery`/`convexMutation`) — reserved for future use.
- `lib/r2.ts`: `getR2PublicUrl(key)` from `EXPO_PUBLIC_R2_PUBLIC_URL`; `uploadImageAsync(uri, jwt)`
  that calls the web upload route + PUTs the file.

### 3. Navigation

Add a **Products** tab → tabs become Home · Orders · Products · Settings.
Products stack: `index` (list), `new` (create), `[id]` (edit + manage actions).

### 4. Screens

- **List** (`products/index.tsx`): search by name, status filter chips
  (all / active / low_stock / out_of_stock), `ProductCard` (thumbnail, name, price +
  sale strikethrough, stock, status badge), pull-to-refresh, FAB → `new`.
- **Form** (`new.tsx`, `[id].tsx` via shared `ProductForm`): name, SKU, price, sale price,
  stock, description, category picker, sizes & colors (tag chips), show-on-storefront toggle,
  multi-image grid. Validation mirrors backend (no negatives, name/SKU required).
- **Manage actions** (on `[id]`): quick `StockStepper` (+/− via `updateStock`),
  storefront visibility toggle (`updateStorefrontVisibility`), delete with confirm.

### 5. Components

`ProductCard`, `ProductStatusBadge` (active/low_stock/out_of_stock), `StockStepper`,
`ImagePickerGrid`, `TagInput`, `CategoryPicker`, `ProductForm` (shared by new/edit).

### 6. i18n

Add `products.*` keys + `tabs.products` to `ar.json`, `en.json`, `fr.json`.
**Arabic = professional MSA** (dashboard/tool UI, not marketing copy).

### 7. Config

- `package.json`: add `expo-image-picker`.
- `app.json`: add `expo-image-picker` plugin + camera/photo permission strings;
  add `EXPO_PUBLIC_R2_PUBLIC_URL`, `EXPO_PUBLIC_WEB_URL` to `eas.json` profiles + `.env.example`.

### 8. Download page (web)

`app/get-app/page.tsx` → `https://www.sitedz.com/get-app`. Polished trilingual landing:
hero, "Download for Android" button (href from `NEXT_PUBLIC_APK_URL`), install steps
(enable unknown sources), feature bullets. Static segment resolves before `[slug]`.

### 9. APK build

`eas build -p android --profile preview` (already produces an APK). Requires the owner's
Expo login (cannot be automated here) → provide the command + post-build step: set
`NEXT_PUBLIC_APK_URL` to the artifact URL (or upload APK to R2) and redeploy web.

## Out of scope

- Image reordering/cropping beyond pick + remove.
- iOS build (Android APK only per request).
- Changes to the money-sound system (already working).

## Deployment

Per CLAUDE.md: no `convex/` schema/function change requires a Convex deploy here (the upload
route is a Next.js change), but `app/api/upload/route.ts` + the download page deploy via the
normal `git push` to `main` → GitHub Actions → Cloudflare Workers.
