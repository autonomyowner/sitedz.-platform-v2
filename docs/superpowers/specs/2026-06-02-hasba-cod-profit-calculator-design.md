# Design: Free COD Profit Calculator (`/hasba`)

**Date:** 2026-06-02
**Status:** Approved (pending spec review)
**Author:** brainstorming session

## Purpose

A free, no-login, client-side **COD profit calculator** for Algerian e-commerce
sellers. It answers the beginner question seen on our Facebook page — *"شريت
منتج بـ40 الف، بقداه نبيع؟"* — while exposing the hidden COD economics
(returns + ads + confirmation rate) that beginners ignore. The depth makes
sitedz look like the expert and drives signups through free value.

It is a **lead-generation tool**, a sibling of the existing `/ticket` shipping
label generator. It reuses the exact same page shape and conversion pattern.

## Non-goals (YAGNI)

- No accounts, no persistence, no backend, no Convex. 100% client-side.
- No saving/sharing of calculations (v1). No PDF export.
- No multi-currency. DZD (دج) only.
- No per-product catalog integration. Standalone numbers only.

## Route & Files

Lives in the `(public-tools)` route group, mirroring `/ticket`.

```
app/(public-tools)/hasba/
  page.tsx                         # server component: SEO metadata, JSON-LD, layout, banner + tool + footer CTA
  _components/
    CalculatorTool.tsx             # "use client" — inputs state, runs math, renders results
    InputsPanel.tsx                # the input fields (cost, price, delivery, return fee, ad/lead, confirm %, return %)
    ResultsPanel.tsx               # headline profit, margin, recommended price, break-even, monthly projection
    MoneyFlowBar.tsx               # visual breakdown bar (cost / delivery / ads / return loss / profit)
    LeadGenBanner.tsx              # top banner (can reuse/copy from /ticket pattern)
    PostResultCTA.tsx              # contextual nudge under results + footer signup CTA
  _lib/
    calc.ts                        # pure calculation functions (testable, no React)
    darijaCopy.ts                  # all Arabic Darija strings + SIGNUP_CTA_URL
```

The page reuses the conversion structure of `app/(public-tools)/ticket/page.tsx`:
LeadGenBanner → intro header (H1 Darija + EN subtitle) → tool → footer CTA →
disclaimer.

## Inputs

All inputs are pre-filled with realistic Algerian defaults so the user sees a
result immediately on page load (no empty state).

| Field | Darija label | Default | Notes |
|---|---|---|---|
| `cost` | سعر الجملة | 4000 | from the FB comment |
| `price` | سعر البيع للكليان | 7500 | the COD price for the product itself |
| `deliveryFee` | فري الليفريزون | 600 | |
| `deliveryPaidBy` | شكون يدفع الليفريزون | `customer` | toggle: `customer` (الكليان يدفع) / `seller` (على حسابك). If customer pays, delivery is pass-through (cost = 0 to seller). |
| `returnFee` | فري الرتور | 300 | seller ALWAYS pays this on a returned parcel |
| `adCostPerLead` | كوست البيبليسيتي لكل ليد | 200 | ad spend per lead/message |
| `confirmRate` | نسبة التأكيد (%) | 60 | % of leads that confirm an order |
| `returnRate` | نسبة الرتور (%) | 25 | % of confirmed orders that come back |

Validation: all numbers ≥ 0; `confirmRate` and `returnRate` clamped to 1–100 and
0–99 respectively (confirmRate must be > 0 to divide; returnRate < 100 to divide).
On invalid/empty input, treat as 0 (or default) rather than throwing.

## Math model (`_lib/calc.ts`)

> **Implementation note (2026-06-02):** the headline metric is expressed **per
> delivered order**, not per confirmed order, so the money-flow breakdown sums
> cleanly to the selling price (`price = product + delivery + ads + return-loss +
> profit`). Ad spend and return losses are blended across delivered orders. This
> is equivalent to the confirmed-order model below, divided by `(1 - returnRate)`.

Per **delivered** order. Let:

- `C` = cost, `P` = price, `Rfee` = returnFee
- `D` = deliveryFee if `deliveryPaidBy === 'seller'`, else 0
- `r` = returnRate / 100, `conf` = confirmRate / 100
- `adPerConfirmed = adCostPerLead / conf`

```
profitPerConfirmed = (1 - r) * (P - C - D)  -  r * Rfee  -  adPerConfirmed
margin% = profitPerConfirmed / P * 100
```

**Recommended price** to hit a target profit `T` per confirmed order:

```
recommendedPrice = C + D + (T + r * Rfee + adPerConfirmed) / (1 - r)
```

**Break-even price** (T = 0):

```
breakEvenPrice = C + D + (r * Rfee + adPerConfirmed) / (1 - r)
```

**Monthly projection** given `ordersPerDay` (confirmed orders/day, default 5):

```
monthlyProfit = profitPerConfirmed * ordersPerDay * 30
```

`calc.ts` exposes pure functions:
`computeProfit(inputs) -> { profitPerConfirmed, margin, breakEvenPrice, adPerConfirmed, breakdown }`
and `recommendPrice(inputs, targetProfit) -> number`. No React, no side effects —
unit-testable.

## Outputs (`ResultsPanel.tsx`)

1. **الربح الصافي الحقيقي لكل كوموند** — big headline number (green if > 0, red if ≤ 0).
2. **الهامش %** — margin badge.
3. **السعر المنصوح بيه** — recommended price, driven by a **target-profit slider**
   (e.g. 500–5000 دج). This is the direct answer to *"بقداه نبيع؟"*.
4. **نقطة التعادل** — break-even price; copy: *"تحت هاد السعر راك تخسر."*
5. **MoneyFlowBar** — a horizontal stacked bar splitting the selling price into:
   سعر الجملة / ليفريزون / بيبليسيتي / خسارة الرتور / الربح. The visual
   "returns + ads eat your margin" moment.
6. **Monthly projection** — *"X كوموند في النهار → Y دج في الشهر"* with an
   `ordersPerDay` input.

When `profitPerConfirmed <= 0` or margin is thin (< 15%), show a contextual
warning + nudge (see Conversion).

## Conversion hooks (Darija, brother-to-brother)

All copy in `darijaCopy.ts`, must pass `sitedz-tone-dz.md` (Algerian Darija only —
never Moroccan, never MSA). Draft strings (to be polished during implementation):

- **Lead-gen banner:** «حساب الربح بلاش. بصح باش تطلّق ستور حقيقي وتتبّع
  الكوموندات أوتوماتيك — ابدأ مع sitedz.» + CTA «جرّب بلاش»
- **Footer CTA:** «واجد باش تبدا تبيع بلا وجع راس؟» + «ابدأ التجربة المجانية ←»
- **Thin-margin nudge (under results):** «الرتور والبيبليسيتي راهم ياكلولك
  الربح. مع sitedz تنقّص الرتور بالتأكيد الأوتوماتيكي والشاتبوت.»

`SIGNUP_CTA_URL` reused from the `/ticket` pattern (points to `/signup`).

## SEO

- `metadata`: Darija title + description, canonical `https://www.sitedz.com/hasba`,
  openGraph (locale `ar_DZ`), twitter card. Mirrors `/ticket` metadata block.
- `SoftwareApplication` JSON-LD: `price: "0"`, `priceCurrency: "DZD"`,
  `inLanguage: ["ar","fr","en"]`, name "sitedz COD Profit Calculator",
  url `https://www.sitedz.com/hasba`.
- Add `/hasba` to `app/sitemap.ts`.

## i18n

The tool defaults to Arabic Darija (RTL). To match `/ticket` (which is
Darija-first with English subtitles), v1 ships **Darija-primary with English
helper subtitles** rather than full 3-language `localText()` wiring. Numbers are
universal. (Full fr/en parity can be a follow-up if needed.)

## Testing

- Unit tests for `_lib/calc.ts`:
  - known-value cases (e.g. defaults → expected profit), break-even returns
    profit ≈ 0 when price = breakEvenPrice, recommendPrice inverts computeProfit
    (round-trip: profit at recommendedPrice ≈ targetProfit).
  - edge: returnRate near 99, confirmRate small, deliveryPaidBy toggle zeroes D.
- Component smoke: defaults render a positive profit; toggling deliveryPaidBy and
  raising returnRate changes the headline.

## Build/deploy notes

- No `convex/` changes → standard deploy: commit & push to `main` (CI deploys
  Workers). No `npx convex deploy` needed.
- Pure client component; no `ConvexHttpClient`, so no lazy-init concern.
- Verify it builds under Workers (`npm run build`).

## Open questions / deferred

- Full fr/en translation parity (deferred to follow-up).
- Save/share calculation via URL query params (nice-to-have, deferred).
