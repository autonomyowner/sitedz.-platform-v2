# Gaza Premium Clothes Template Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the "Gaza" (غزة) monochrome clothes-boutique storefront template — giant-typography hero, dark category strip — selectable only by activated (paid) sellers.

**Architecture:** New sections file `lib/templates/gaza.ts` registered in the template registry (like atelier/maxon/linen). One new render component, `TypographicHero`, dispatched when a hero section has `content.layout === 'typographic'` (the `layout` field already exists in both the client section type and the Convex `applyTemplate` validator — no schema change). Gating is two-layer: locked card in the editor UI + `ConvexError` in `convex/storefronts.ts:applyTemplate`.

**Tech Stack:** Next.js 15 / React 19 / Tailwind, Convex. No test runner exists in this repo — verification is `npm run lint` + `npx tsc --noEmit` + manual editor preview.

**Spec:** `docs/superpowers/specs/2026-07-13-gaza-template-design.md`

---

### Task 1: Template definition — `lib/templates/gaza.ts` + registry entry

**Files:**
- Create: `lib/templates/gaza.ts`
- Modify: `lib/templates/index.ts` (import, `TemplateConfig.paidOnly`, `templateStyles`, registry entry)
- Modify: `components/storefront/StorefrontLayout.tsx:41-44` (FONT_WEIGHTS for Archivo)

- [ ] **Step 1: Create `lib/templates/gaza.ts`**

```typescript
import { StorefrontSection } from '@/components/storefront/sections';

// GAZA — premium clothes template (activated sellers only)
// Monochrome fashion look inspired by the GAZU reference: giant boutique-name
// typography hero, dark category tiles, dark "new season" strip, trust bar, grid.

export const gazaTemplate: StorefrontSection[] = [
  {
    id: 'announcement-1',
    type: 'announcement',
    order: 0,
    enabled: true,
    content: {
      title: 'Free delivery to all 58 wilayas · Cash on delivery',
      titleAr: 'توصيل لكل الولايات · الدفع عند الاستلام',
      backgroundColor: '#111111',
      textColor: '#ffffff',
    },
  },
  {
    id: 'hero-1',
    type: 'hero',
    order: 1,
    enabled: true,
    content: {
      layout: 'typographic',
      subtitle: 'Fashion that moves with you.',
      subtitleAr: 'موضة تمشي معاك.',
      ctaText: 'Shop now',
      ctaTextAr: 'تسوق درك',
      ctaLink: '#products',
      backgroundColor: '#e8e6e1',
      textColor: '#111111',
    },
  },
  {
    id: 'categoryShowcase-1',
    type: 'categoryShowcase',
    order: 2,
    enabled: true,
    content: {
      backgroundColor: '#111111',
      textColor: '#ffffff',
      productsPerRow: 3,
    },
  },
  {
    id: 'featured-1',
    type: 'featured',
    order: 3,
    enabled: true,
    content: {
      title: 'New Season',
      titleAr: 'جديد الموسم',
      productCount: 4,
      backgroundColor: '#111111',
      textColor: '#ffffff',
    },
  },
  {
    id: 'features-1',
    type: 'features',
    order: 4,
    enabled: true,
    content: {
      backgroundColor: '#f4f2ee',
      textColor: '#111111',
      items: [
        { title: 'Fast delivery', titleAr: 'توصيل سريع', description: 'To all 58 wilayas', descriptionAr: 'لكامل 58 ولاية' },
        { title: 'Easy returns', titleAr: 'إرجاع ساهل', description: 'Simple exchange', descriptionAr: 'تبديل بلا صداع' },
        { title: 'Quality assured', titleAr: 'جودة مضمونة', description: 'Checked pieces', descriptionAr: 'قطع مختارة وحدة بوحدة' },
        { title: 'COD', titleAr: 'الدفع عند الاستلام', description: 'Pay on delivery', descriptionAr: 'تخلص كي توصلك' },
      ],
    },
  },
  {
    id: 'grid-1',
    type: 'grid',
    order: 5,
    enabled: true,
    content: {
      title: 'The full collection',
      titleAr: 'الكولكسيون كاملة',
      productsPerRow: 4,
      showFilters: false,
      backgroundColor: '#ffffff',
      textColor: '#111111',
    },
  },
];

// Strict monochrome: near-black on warm gray / white.
export const gazaColors = {
  primary: '#111111',
  accent: '#111111',
  background: '#ffffff',
  text: '#111111',
  headerBg: '#e8e6e1',
  footerBg: '#111111',
};

// Heavy geometric sans for the giant hero type.
export const gazaFonts = {
  display: 'Archivo',
  body: 'Jost',
  arabic: 'Cairo',
};

export const gazaFooter = {
  showPoweredBy: true,
  customText: undefined,
  links: [],
};
```

- [ ] **Step 2: Register in `lib/templates/index.ts`**

Add the import after the linen import (line 8):

```typescript
import { gazaTemplate, gazaColors, gazaFooter, gazaFonts } from './gaza';
```

In `TemplateConfig`, after the `premium?: boolean;` field (line 47), add:

```typescript
  // Requires seller.isActivated (paid) — trial sellers see it locked.
  paidOnly?: boolean;
```

In `templateStyles` (after the `linen` line):

```typescript
  gaza: { cardStyle: 'portrait', marquee: false },
```

In the `templates` record, after the `linen` entry:

```typescript
  gaza: {
    id: 'gaza',
    name: 'Gaza',
    nameAr: 'غزة',
    description: 'Monochrome fashion statement — giant typography hero, dark category tiles',
    descriptionAr: 'موضة أبيض وأسود — اسم البوتيك بخط عملاق، وفئات على خلفية داكنة',
    sections: gazaTemplate,
    colors: gazaColors,
    footer: gazaFooter,
    fonts: gazaFonts,
    premium: true,
    paidOnly: true,
  },
```

- [ ] **Step 3: Add Archivo weights to `components/storefront/StorefrontLayout.tsx`**

The css2 API 400s if you request unpublished weights; `FONT_WEIGHTS` (line 41) maps exceptions. The giant hero type needs 800/900. Add to the map:

```typescript
  Archivo: '400;500;600;700;800;900',
```

- [ ] **Step 4: Verify it compiles**

Run: `npx tsc --noEmit` (from `D:\sitedz`)
Expected: no new errors (pre-existing errors, if any, are unrelated — note them).

- [ ] **Step 5: Commit**

```bash
git add lib/templates/gaza.ts lib/templates/index.ts components/storefront/StorefrontLayout.tsx
git commit -m "feat: add Gaza premium clothes template definition (paid-only)"
```

---

### Task 2: TypographicHero component + dispatch

**Files:**
- Create: `components/storefront/sections/TypographicHero.tsx`
- Modify: `components/storefront/sections/SectionRenderer.tsx` (new `boutiqueName` prop + hero dispatch)
- Modify: `components/storefront/StorefrontView.tsx:77-92` (pass `boutiqueName`)

- [ ] **Step 1: Create `components/storefront/sections/TypographicHero.tsx`**

Design notes: boutique name rendered as one giant auto-scaling line (`fontSize = min(64/nameLength vw, 20vw)`), seller's hero image layered on top (z-10, object-contain — works with any framed photo, no cutout needed). Falls back to typography-only when no image. Tagline top-start, CTA + "new collection" label bottom row. RTL via `dir`.

```tsx
'use client';

import { getR2PublicUrl } from '@/lib/r2';
import { useLanguage } from '@/lib/LanguageContext';
import { localText } from '@/lib/translations';

interface TypographicHeroProps {
  content: {
    subtitle?: string;
    subtitleAr?: string;
    imageKey?: string;
    backgroundColor?: string;
    textColor?: string;
    ctaText?: string;
    ctaTextAr?: string;
    ctaLink?: string;
  };
  boutiqueName: string;
  fonts?: {
    display: string;
    body: string;
    arabic: string;
  };
}

// GAZU-style hero: the boutique name as massive display type with the seller's
// hero image layered over the letters. Used when a hero section sets
// content.layout === 'typographic' (currently only the Gaza template).
export default function TypographicHero({ content, boutiqueName, fonts }: TypographicHeroProps) {
  const { language } = useLanguage();
  const isRTL = language === 'ar';

  const subtitle = isRTL ? (content.subtitleAr || content.subtitle) : content.subtitle;
  const ctaText = isRTL ? (content.ctaTextAr || content.ctaText) : content.ctaText;
  const imageUrl = content.imageKey ? getR2PublicUrl(content.imageKey) : null;

  const bg = content.backgroundColor || '#e8e6e1';
  const ink = content.textColor || '#111111';
  const displayFont = fonts ? `'${fonts.display}', sans-serif` : 'inherit';

  // Scale the giant name to roughly fill the viewport width regardless of length.
  const nameLength = Math.max(boutiqueName.length, 3);
  const nameFontSize = `min(${(64 / nameLength).toFixed(2)}vw, 20vw)`;

  return (
    <section
      dir={isRTL ? 'rtl' : 'ltr'}
      className="relative overflow-hidden flex flex-col justify-between min-h-[88vh] pt-28 pb-8"
      style={{ backgroundColor: bg }}
    >
      {/* Tagline (top-start) */}
      {subtitle && (
        <p
          className="relative z-20 px-6 md:px-12 text-[11px] md:text-xs tracking-[0.35em] uppercase max-w-[260px] leading-relaxed"
          style={{ color: ink, fontFamily: fonts ? `'${fonts.body}', sans-serif` : 'inherit' }}
        >
          {subtitle}
        </p>
      )}

      {/* Giant boutique name with the hero image layered over it */}
      <div className="relative flex-1 flex items-center justify-center min-h-[46vh] my-4">
        <h1
          className="absolute inset-0 flex items-center justify-center select-none uppercase font-black leading-none text-center whitespace-nowrap"
          style={{ fontFamily: displayFont, color: ink, fontSize: nameFontSize, letterSpacing: '-0.02em' }}
        >
          {boutiqueName}
        </h1>
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={boutiqueName}
            className="relative z-10 max-h-[52vh] md:max-h-[60vh] w-auto max-w-[85vw] object-contain"
          />
        )}
      </div>

      {/* Bottom row: CTA (start) + collection label (end) */}
      <div className="relative z-20 flex items-end justify-between gap-4 px-6 md:px-12">
        <div className="flex items-center gap-6">
          {ctaText && (
            <a
              href={content.ctaLink || '#products'}
              className="px-8 py-3.5 text-[11px] tracking-[0.25em] uppercase font-semibold transition-opacity hover:opacity-80"
              style={{ backgroundColor: ink, color: '#ffffff' }}
            >
              {ctaText}
            </a>
          )}
          <a
            href="#products"
            className="hidden sm:inline-block text-[11px] tracking-[0.25em] uppercase underline underline-offset-8"
            style={{ color: ink }}
          >
            {localText(language, { ar: 'اكتشف الجديد', en: 'Explore new in', fr: 'Découvrir' })}
          </a>
        </div>
        <p
          className="text-[10px] md:text-[11px] tracking-[0.3em] uppercase text-end leading-loose"
          style={{ color: ink }}
        >
          {localText(language, { ar: 'كولكسيون جديدة', en: 'New collection', fr: 'Nouvelle collection' })}
          <br />
          {new Date().getFullYear()}
        </p>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Dispatch in `components/storefront/sections/SectionRenderer.tsx`**

Add the import after the HeroSection import (line 6):

```typescript
import TypographicHero from './TypographicHero';
```

Add `boutiqueName` to `SectionRendererProps` (after `cardStyle?: CardStyle;`, line 62):

```typescript
  /** Store name — rendered as giant display type by the typographic hero. */
  boutiqueName?: string;
```

Add it to the destructured params (after `cardStyle = 'portrait',`):

```typescript
  boutiqueName = '',
```

Replace the `case 'hero':` block (lines 83-91) with:

```typescript
    case 'hero':
      if (section.content.layout === 'typographic') {
        return (
          <TypographicHero
            content={section.content}
            boutiqueName={boutiqueName}
            fonts={fonts}
          />
        );
      }
      return (
        <HeroSection
          content={section.content}
          primaryColor={primaryColor}
          accentColor={accentColor}
          fonts={fonts}
        />
      );
```

- [ ] **Step 3: Pass `boutiqueName` from `components/storefront/StorefrontView.tsx`**

In the `MemoSectionRenderer` call (lines 77-92), add after `cardStyle={cardStyle}`:

```tsx
            boutiqueName={storefront.boutiqueName}
```

(The editor's `EditorPreview` merges live state into a `previewStorefront` and renders this same `StorefrontView`, so the live preview gets the typographic hero for free.)

- [ ] **Step 4: Verify compile + lint**

Run: `npx tsc --noEmit` then `npm run lint`
Expected: no new errors.

- [ ] **Step 5: Commit**

```bash
git add components/storefront/sections/TypographicHero.tsx components/storefront/sections/SectionRenderer.tsx components/storefront/StorefrontView.tsx
git commit -m "feat: typographic hero variant for Gaza template"
```

---

### Task 3: Editor gating — locked card for non-activated sellers

**Files:**
- Modify: `app/dashboard/storefront/editor/page.tsx` (premium-card map inside `templatePicker`, ~lines 520-548)

- [ ] **Step 1: Lock paid-only templates in the premium cards**

In the `premiumTemplates.map((template) => { ... })` block, `seller` is already in component scope (`useCurrentSeller()`). Replace the map body:

```tsx
            {premiumTemplates.map((template) => {
              const isActive = selectedTemplateId === template.id;
              const isLocked = !!template.paidOnly && !seller?.isActivated;
              return (
                <button
                  key={template.id}
                  onClick={() => {
                    if (isLocked) {
                      showToast(
                        'error',
                        localText(language, {
                          ar: 'قالب غزة حصري للحسابات المفعّلة — فعّل حسابك باش تستعملو',
                          en: 'This template is exclusive to activated accounts — activate to use it',
                          fr: 'Modèle réservé aux comptes activés — activez votre compte pour l’utiliser',
                        }),
                      );
                      return;
                    }
                    setPendingTemplateId(template.id);
                  }}
                  className={`${horizontal ? 'flex-shrink-0 w-44 ' : ''}relative text-start border rounded-xl overflow-hidden transition-all ${
                    isActive
                      ? 'border-[#0054A6] ring-2 ring-[#0054A6]/20'
                      : 'border-slate-200 hover:border-[#0054A6]'
                  }`}
                >
                  {/* Color preview strip */}
                  <div className="h-12 flex" style={{ backgroundColor: template.colors.background }}>
                    <div className="flex-1" style={{ backgroundColor: template.colors.background }} />
                    <div className="w-1/4" style={{ backgroundColor: template.colors.primary }} />
                    <div className="w-1/4" style={{ backgroundColor: template.colors.accent }} />
                  </div>
                  {isLocked ? (
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide text-white bg-slate-900 flex items-center gap-1">
                      <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2a5 5 0 00-5 5v3H6a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2v-8a2 2 0 00-2-2h-1V7a5 5 0 00-5-5zm-3 8V7a3 3 0 016 0v3H9z" />
                      </svg>
                      {localText(language, { ar: 'حصري', en: 'Exclusive', fr: 'Exclusif' })}
                    </span>
                  ) : (
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide text-white bg-[#F7941D]">
                      {localText(language, { ar: 'بريميوم', en: 'Premium', fr: 'Premium' })}
                    </span>
                  )}
                  <div className="px-2.5 py-2 bg-white">
                    <span className={`block text-xs font-medium ${isActive ? 'text-[#0054A6]' : 'text-slate-700'}`}>
                      {getTemplateName(template, language)}
                    </span>
                  </div>
                </button>
              );
            })}
```

- [ ] **Step 2: Verify compile + lint**

Run: `npx tsc --noEmit` then `npm run lint`
Expected: no new errors.

- [ ] **Step 3: Commit**

```bash
git add app/dashboard/storefront/editor/page.tsx
git commit -m "feat: lock paid-only templates in editor for non-activated sellers"
```

---

### Task 4: Backend gating — reject paid-only templates in Convex

**Files:**
- Modify: `convex/storefronts.ts` (imports + `applyTemplate` handler, ~line 466)

- [ ] **Step 1: Enforce activation in `applyTemplate`**

Extend the values import at the top of the file:

```typescript
import { v, ConvexError } from "convex/values";
```

Add above the `applyTemplate` export (~line 428):

```typescript
// Templates that require an activated (paid) account — trial access is not enough.
// Kept in sync with `paidOnly: true` entries in lib/templates/index.ts.
const ACTIVATION_REQUIRED_TEMPLATES = ["gaza"];
```

In the handler, right after `const seller = await requireActiveSeller(ctx);` (line 467):

```typescript
    if (ACTIVATION_REQUIRED_TEMPLATES.includes(args.templateId) && !seller.isActivated) {
      throw new ConvexError("This template requires an activated account");
    }
```

- [ ] **Step 2: Verify compile**

Run: `npx tsc --noEmit`
Expected: no new errors.

- [ ] **Step 3: Commit**

```bash
git add convex/storefronts.ts
git commit -m "feat: server-side activation gate for paid-only templates"
```

---

### Task 5: Verification & ship

- [ ] **Step 1: Run `npm run lint`** — expected: passes (or only pre-existing warnings).

- [ ] **Step 2: Manual preview** — run `npm run dev` + `npx convex dev` (two terminals). In `/dashboard/storefront/editor`:
  - As an **activated** seller: Gaza card shows "بريميوم"-style Exclusive treatment unlocked → apply → preview shows typographic hero (giant boutique name), dark category tiles, dark New Season strip, trust bar, grid. Check Arabic (RTL) and English (LTR), and hero with + without an uploaded hero image.
  - As a **trial** seller (`isActivated` false): Gaza card shows 🔒 حصري badge; clicking shows the toast and does NOT open the apply-confirm dialog.
  - Confirm atelier/maxon/linen + standard templates still render unchanged.

- [ ] **Step 3: Deploy** — `convex/` was modified, so per CLAUDE.md: `npx convex deploy --yes` FIRST, then `git push` to `main` (CI deploys the frontend). **Confirm with the user before deploying** (convex change — per user's standing preference).
