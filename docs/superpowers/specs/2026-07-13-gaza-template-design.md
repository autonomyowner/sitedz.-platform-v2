# Gaza — Premium Clothes Storefront Template (Activated Sellers Only)

**Date:** 2026-07-13
**Status:** Approved design, pending implementation plan

## Goal

Add a new storefront template, **Gaza** (id: `gaza`, Arabic: **غزة**), for clothing
boutiques, inspired by the "GAZU" monochrome fashion homepage reference
(`D:\sitedz\pich video\ma5za content grok\landinge page template\`). Unlike the
existing premium templates (atelier/maxon/linen, usable during trial), Gaza is
**exclusive to activated (paid) sellers** — `seller.isActivated === true`.

## Visual identity (from reference)

- Strictly monochrome: near-black `#111111`, warm gray `#e8e6e1`, white.
- Signature hero: the boutique name rendered as **massive display typography**,
  with the seller's hero image layered over the middle of the letters.
- Dark category strip, oversized "new season" split section, trust-icons bar,
  clean portrait product grid.

## Architecture — Approach A (extend template-style system)

No new section types, no schema changes. Follow the atelier/maxon/linen pattern:
a sections file + entry in the registry + flags in `templateStyles`.

### 1. Template file — `lib/templates/gaza.ts`

Sections in order:

1. **Announcement bar** — black bg, white text: "توصيل لكل الولايات · الدفع عند الاستلام".
2. **Hero (typographic variant)** — warm-gray bg (`#e8e6e1`). Boutique name as
   giant auto-scaling display type; seller's hero image (any framed photo, no
   background removal) layered over the letters; small tagline top-start;
   black "Shop now" CTA + "New collection" label. **Fallback:** typography-only
   when no hero image is set.
3. **Category showcase (dark tiles)** — black strip; seller's categories as
   image tiles with name + "تسوق ←" link.
4. **Collection split ("New Season")** — image one side, oversized heading +
   CTA the other; alternating gray/black blocks.
5. **Features (trust bar)** — 4 items, line icons: توصيل سريع، إرجاع ساهل،
   جودة مضمونة، دفع عند الاستلام.
6. **Product grid** — "Best of {boutique}" heading + VIEW ALL link, portrait
   cards, light bg.

### 2. Fonts & colors

- Fonts: display **Archivo** (heavy geometric sans for giant type),
  body **Jost**, arabic **Cairo**.
- Colors: primary `#111111`, accent `#111111`, background `#e8e6e1` (hero) /
  `#ffffff` (sections), footer near-black.

### 3. Style flags — `lib/templates/index.ts`

Extend `TemplateStyle` with optional fields (defaults preserve all existing
templates unchanged):

```ts
interface TemplateStyle {
  cardStyle: CardStyle;
  marquee: boolean;
  heroStyle?: 'default' | 'typographic';
  darkCategoryTiles?: boolean;
}
templateStyles.gaza = { cardStyle: 'portrait', marquee: false, heroStyle: 'typographic', darkCategoryTiles: true };
```

`HeroSection.tsx` branches on `heroStyle`; the category showcase section
branches on `darkCategoryTiles`.

### 4. Gating (activated-only)

- `TemplateConfig.paidOnly?: boolean` — set only on `gaza`.
- **Editor** (`app/dashboard/storefront/editor/page.tsx`): read seller's
  `isActivated`; if false, the Gaza card renders locked (🔒 badge + CTA linking
  to the founder-offer page), Apply disabled.
- **Backend** (`convex/storefronts.ts`, mutation saving `templateId`):
  `ACTIVATION_REQUIRED_TEMPLATES = ['gaza']`; throw `ConvexError` when the
  seller is not activated. Trial sellers keep full access to atelier/maxon/
  linen — no behavior change for existing templates.

### 5. i18n

Trilingual name/description in the registry (name: Gaza / غزة). Default section
content ships Arabic (Darija for customer-facing microcopy per DZ content
rules) + English, all editable by the seller as usual.

## Error handling

- No hero image → typography-only hero (no broken layout).
- No categories → category strip hides itself (existing section behavior).
- Non-activated seller posting `templateId: 'gaza'` directly → `ConvexError`.

## Testing

- Editor preview with a test storefront: with/without hero image, RTL + LTR.
- Trial (non-activated) seller: locked card in editor AND mutation rejected.
- Regression: atelier/maxon/linen + standard templates render unchanged
  (`getTemplateStyle` defaults).
- Since gating touches `convex/`, deploy with `npx convex deploy --yes` before
  pushing (per CLAUDE.md deployment rule).
