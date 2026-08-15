# Yalidine Label Generator — Design Spec

**Date:** 2026-05-20
**Status:** Approved for implementation
**Owner:** sitedz team
**Timeline:** ~16 hours, ship this week

---

## 1. Purpose

Build and ship a free, ungated public tool — a Yalidine-format shipping label generator — at `sitedz.com/yalidine` and the subdomain `yalidine.sitedz.com`. The tool serves two goals:

1. **SEO wedge** — capture searches like "yalidine label generator", "générateur étiquette yalidine", "ملصق ياليدين مجاني" and adjacent long-tail.
2. **Lead-gen funnel** — demonstrate sitedz's competence around Yalidine workflows and route visitors into the paid SaaS signup (`/signup`).

The tool is deliberately **ungated** (no signup, no email capture, no account). 100% client-side label generation — no Yalidine API calls, no per-label server cost.

## 2. Scope

### In scope (v1)

- Public page at `/yalidine` with two tabs:
  - **Single label** — fillable form → preview → PDF download
  - **Bulk CSV** — downloadable CSV template, upload of N rows → multi-page PDF
- Yalidine-style A6 (100×150mm) label visual rendered as HTML/CSS, exported to PDF
- Barcode (Code 128) and QR code on every label
- Trilingual UI and label content (AR / FR / EN), default bilingual FR+AR on the label
- Three SEO content pages: `/yalidine/faq`, `/yalidine/comment-utiliser`, `/yalidine/format-etiquette`
- Subdomain support: `yalidine.sitedz.com` rewrites to `/yalidine/*`
- Sitemap and schema.org structured data
- Lead-gen CTAs (above-fold banner, post-generation prompt, footer CTA) in Algerian Darija

### Out of scope (v1, deferred to v2 or later)

- Real Yalidine API integration (labels are visual-only; no real tracking numbers)
- Yalidine logo or any trademarked imagery
- Email-gated PDF download
- Per-wilaya SEO landing pages (`/yalidine/[wilaya]`)
- Multi-provider labels (ZR Express, Procolis, Maystro, Ecotrack formats)
- Saved labels / account / history (privacy-first, no storage)
- Returns / exchange label variants

## 3. User Flows

### 3.1 Single label

```
User lands on /yalidine
  → Sees [Single label | Bulk CSV] tabs, Single selected by default
  → Fills form fields (sender, receiver, order)
  → Live preview updates as they type
  → Clicks "Generate PDF"
  → Browser downloads label.pdf (A6, 100×150mm)
  → Post-generation CTA appears: "Want real Yalidine tracking? Try sitedz free →"
```

### 3.2 Bulk CSV

```
User clicks "Bulk CSV" tab
  → Sees "Download template" button + drop zone
  → Downloads template.csv (header row + 1 example row)
  → Fills in their orders (N rows)
  → Drags CSV onto drop zone
  → Sees preview list (N labels detected)
  → Clicks "Generate PDF (N labels)"
  → Browser downloads labels.pdf (N pages, one label per page)
```

## 4. Form Fields & CSV Schema

### 4.1 Single label form

| Section | Field | Type | Required | Default / Note |
|---------|-------|------|----------|----------------|
| Sender | Name | text | yes | — |
| Sender | Phone | tel | yes | Algerian format (0X XX XX XX XX) |
| Sender | Wilaya | select (58) | yes | — |
| Receiver | Name | text | yes | — |
| Receiver | Phone | tel | yes | — |
| Receiver | Address | text | yes | Street + building |
| Receiver | Commune | text or select | yes | Free text if commune list unavailable for that wilaya |
| Receiver | Wilaya | select (58) | yes | — |
| Receiver | Delivery type | radio | yes | "Domicile" (default) or "Stop-desk" |
| Order | Reference | text | no | Auto-generated `MA5-YYYYMMDD-XXXX` if blank |
| Order | Product name | text | yes | — |
| Order | COD amount (DZD) | number | yes | Integer ≥ 0 |
| Order | Weight (kg) | number | no | Default 1, range 0.1–30 |
| Order | Notes | text | no | Free text |

### 4.2 CSV template

Column headers (one row per shipment):

```
sender_name,sender_phone,sender_wilaya,
receiver_name,receiver_phone,receiver_address,receiver_commune,receiver_wilaya,
delivery_type,
order_reference,product_name,cod_amount,weight,notes
```

- `sender_wilaya` and `receiver_wilaya` accept either wilaya code (1–58) OR wilaya name (in FR or AR).
- `delivery_type` accepts: `domicile` | `stopdesk` | `home` | `desk` (case-insensitive).
- Empty `order_reference` is auto-filled.
- Missing required fields cause the row to be flagged in the preview list and excluded from the PDF.

## 5. Label Visual

### 5.1 Layout (A6, 100×150mm portrait)

```
┌──────────────────────────────────────────┐
│  LABEL · ملصق               [QR code]    │
│                                          │
│  ║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║║   │
│  MA5-20260520-A1B2C3                     │
│                                          │
│  ─────────────────────────────────────   │
│  EXPÉDITEUR · المرسل                     │
│  [Sender name]                           │
│  [Phone] · [Origin Wilaya]               │
│                                          │
│  ─────────────────────────────────────   │
│  DESTINATAIRE · المستلم                  │
│  [Receiver name]                         │
│  [Street address]                        │
│  [Commune], [Destination Wilaya]         │
│  Tél: [Phone]                            │
│                                          │
│  ─────────────────────────────────────   │
│  PRODUIT: [Name]      COD: [Amount] DZD  │
│  POIDS:   [kg]        TYPE: [STOPDESK]   │
│                                          │
│  [Notes if any]                          │
│  ─────────────────────────────────────   │
│  Generated by sitedz.com · للاستعمال    │
│  الداخلي · For internal use only         │
└──────────────────────────────────────────┘
```

### 5.2 Field rules

- Field labels are bilingual FR+AR by default (each label line shows both).
- Optional language toggle in the form: "Label language" → FR+AR | FR only | AR only | EN only.
- Reference format: `MA5-{YYYYMMDD}-{6-char base36}` (e.g., `MA5-20260520-A1B2C3`).
- Barcode encodes the full reference string using Code 128.
- QR code encodes the reference + `sitedz.com/yalidine` URL (so a Yalidine staff scan resolves back to a sitedz-branded page — minor brand impression).
- Stamp at footer of every label: *"للاستعمال الداخلي · For internal use only · sitedz.com"*.

## 6. Technical Architecture

### 6.1 Routing

```
app/(public-tools)/yalidine/
  layout.tsx                    # Lightweight layout: header, language toggle, no auth
  page.tsx                      # Main tool — server shell + client tabs component
  faq/page.tsx                  # SEO depth
  comment-utiliser/page.tsx     # SEO how-to (with screenshots/diagrams)
  format-etiquette/page.tsx     # SEO format spec page
  _components/
    LabelToolTabs.tsx           # Client — tab switcher (Single | Bulk)
    SingleLabelForm.tsx         # Client — form with validation + live preview
    BulkUploader.tsx            # Client — CSV drop zone + preview list
    LabelPreview.tsx            # Client — renders one label as styled HTML/CSS
    LabelPDFButton.tsx          # Client — html-to-image + jspdf, single or multi-page
    LeadGenBanner.tsx           # Client — above-fold CTA
    PostGenerationCTA.tsx       # Client — shown after PDF download
    LabelDisclaimer.tsx         # Static — trademark + usage notice
    LanguageToggleSimple.tsx    # Client — minimal trilingual toggle (or reuse global)
  _lib/
    csvTemplate.ts              # CSV header + example row generator
    csvParse.ts                 # papaparse wrapper + row validation
    labelData.ts                # Type definitions for label data
    referenceGen.ts             # MA5-YYYYMMDD-XXXXXX generator
    wilayasMap.ts               # If not already global: code↔name↔slug
```

### 6.2 Middleware change

In `middleware.ts`, add `yalidine` to `RESERVED_SUBDOMAINS`:

```typescript
const RESERVED_SUBDOMAINS = new Set([
  "www", "api", "admin", "dashboard", "mail", "smtp",
  "ftp", "cdn", "static", "dev", "staging", "app",
  "yalidine",  // public tool subdomain
]);
```

And add a subdomain rewrite branch so `yalidine.sitedz.com/*` rewrites to `/yalidine/*` (the existing subdomain rewrite logic already handles this once `yalidine` is reserved — it just falls through `NextResponse.next()`. We need to add a new branch BEFORE that early-return that explicitly rewrites to `/yalidine/*`):

```typescript
if (subdomain === "yalidine") {
  const url = request.nextUrl.clone();
  const path = request.nextUrl.pathname;
  url.pathname = path === "/" ? "/yalidine" : `/yalidine${path}`;
  return NextResponse.rewrite(url);
}
if (RESERVED_SUBDOMAINS.has(subdomain)) {
  return NextResponse.next();
}
```

### 6.3 Existing-slug collision check

Before reserving `yalidine` as a subdomain, run a one-time check against Convex `storefronts` to ensure no published seller has slug `yalidine`. If one exists:
- Reach out to that seller and ask them to migrate to a different slug, OR
- Force-migrate them (admin override) and notify them by email.

Mutation needed: `convex/storefronts.ts:checkSlugInUse` (likely already exists as part of slug validation — re-use).

### 6.4 Dependencies to add

```jsonc
{
  "jspdf": "^2.5.x",        // PDF generation
  "jsbarcode": "^3.11.x",   // Code 128 barcode rendering (to <canvas>)
  "qrcode": "^1.5.x",       // QR code rendering (to <canvas> or data URL)
  "papaparse": "^5.4.x"     // CSV parsing
}
```

Already in repo:
- `html-to-image` — used to capture the styled label DOM as PNG before embedding in jspdf

No new server-side dependencies. No Convex changes.

### 6.5 PDF generation flow

```
Single label:
  HTML label DOM → html-to-image.toPng() → jspdf.addImage() → jspdf.save("label.pdf")

Bulk:
  for each row in parsed CSV:
    Render <LabelPreview data={row} /> hidden off-screen
    html-to-image.toPng() → addImage to jspdf
    addPage() between labels
  jspdf.save("labels.pdf")
```

Page size in jspdf: `[100, 150]` mm portrait, unit `'mm'`.

### 6.6 Sitemap

In `app/sitemap.ts`, append:

```typescript
const yalidinePages: MetadataRoute.Sitemap = [
  { url: `${baseUrl}/yalidine`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
  { url: `${baseUrl}/yalidine/faq`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
  { url: `${baseUrl}/yalidine/comment-utiliser`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
  { url: `${baseUrl}/yalidine/format-etiquette`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
];
return [...staticPages, ...yalidinePages, ...storefrontPages];
```

## 7. SEO Strategy

### 7.1 Target queries per page

| URL | Primary queries (FR / AR / EN) |
|-----|-------------------------------|
| `/yalidine` | "générateur étiquette yalidine", "yalidine label generator free", "مولّد ملصقات ياليدين مجاني" |
| `/yalidine/faq` | "questions étiquette yalidine", "yalidine label questions", "اسئلة عن ملصق ياليدين" |
| `/yalidine/comment-utiliser` | "comment imprimer étiquette yalidine", "how to print yalidine label", "كيفاش نطبع ملصق ياليدين" |
| `/yalidine/format-etiquette` | "format étiquette yalidine", "yalidine label dimensions", "مقاسات ملصق ياليدين" |

### 7.2 On-page SEO requirements

- One H1 per page with the primary keyword
- Meta `title` and `description` per page, manually written, ≤60 / ≤155 chars
- OG image (1200×630) generated once: clean shot of the tool + tagline
- Trilingual content via existing `useLanguage()` hook (Arabic content must follow `CLAUDE.md` DZ Content Writing Rules — Algerian Darija only)
- Internal linking: tool ↔ FAQ ↔ how-to ↔ format-spec (cross-link in body and footer of each)
- Structured data on `/yalidine`: schema.org `SoftwareApplication` with `applicationCategory: "BusinessApplication"`, `offers.price: "0"`, `inLanguage: ["ar","fr","en"]`

### 7.3 Content for FAQ / how-to / format pages

All copy written in three languages (AR / FR / EN). Arabic content authored per `sitedz-tone-dz.md` — Algerian Darija, models Ismail Roji / Flan DZ, banned-Moroccan-words table strictly observed.

- **FAQ** — 8–12 Q&As: "Can Yalidine accept this label?", "Is the tracking number real?", "What size is the PDF?", "Can I edit after generating?", etc.
- **Comment utiliser** — Step-by-step walkthrough with screenshots/diagrams of the tool and a printed label.
- **Format étiquette** — Technical breakdown of the label: A6 size, Code 128 barcode, required fields, why this format works for Yalidine drop-off.

## 8. Lead-Gen

No email gate. Three CTA surfaces, all linking `/signup?utm_source=yalidine-tool&utm_medium=organic&utm_campaign=label-generator`:

### 8.1 Above-fold banner (on `/yalidine` only)

> *"sitedz يدير الكوموندات تاعك اوتوماتيك — يولد الملصقات على كل كوموند، يدير ليفريزون، ويعرف فايدتك. **جرّب 14 يوم مجانا** ←"*

### 8.2 Post-generation modal (after single or bulk PDF downloads)

> *"هذا الملصق ولّدتو بيدك. مع sitedz، يولد اوتوماتيك على كل كوموند تجي — ومع تراكينغ ياليدين الحقيقي. **شوف كيفاش** ←"*

Dismissable. Does not block the PDF download.

### 8.3 Footer CTA (on FAQ / how-to / format-spec pages)

> *"تحب حل كامل؟ ستور + ملصقات + توصيل + شات بوت في بلاصة وحدة. **جرّب 14 يوم** ←"*

All Arabic copy verified against `sitedz-tone-dz.md` and the CLAUDE.md banned-words table before shipping.

## 9. Legal / Trademark Guardrails

- **No Yalidine logo** anywhere on the tool, label, or marketing copy.
- Tool branded as *"Free Shipping Label Generator · مولّد ملصقات شحن مجاني"* in the H1 and meta. Yalidine name appears in body copy and URL only, framed as "compatible with Yalidine format".
- Footer disclaimer on every tool page (FAQ included):
  > *"sitedz is an independent platform and is not affiliated with, endorsed by, or sponsored by Yalidine. 'Yalidine' is a trademark of its respective owner. Generated labels are for internal/reference use only — for real shipping, use Yalidine's official platform or sitedz's automated integration."*
- Footer stamp on every label PDF:
  > *"للاستعمال الداخلي · For internal use only · sitedz.com"*

## 10. Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Yalidine sends a takedown over name/path usage | Pre-launch legal sanity check: the URL `/yalidine` and the name "Yalidine-compatible" are nominative use (descriptive, not source-indicating). No logo, no claim of affiliation, prominent disclaimer. If a takedown lands, rebrand to `/livraison-label` and 301 redirect. |
| Users print these labels and expect Yalidine to accept them as official shipments | Prominent "for internal use only" stamp on every label + UI notice above the form + line in the FAQ. |
| Subdomain `yalidine.sitedz.com` conflicts with an existing seller slug | Run `convex/storefronts.ts` check before reserving. If conflict, migrate seller first. |
| Heavy traffic spikes | Tool is 100% client-side after first paint. Static asset traffic only — Cloudflare absorbs. No per-label server cost. |
| Trilingual content quality (Arabic must be Algerian Darija) | All copy passes through `sitedz-tone-dz.md` check before merging. Reviewed against banned-words table in CLAUDE.md. |
| PDF quality on thermal printers | Test on at least one real thermal printer (or thermal-printer-simulator browser extension) before flipping live. Verify barcode is scannable. |

## 11. Timeline & Effort Estimate

| Step | Hours |
|------|-------|
| Add `yalidine` to reserved subdomains + middleware rewrite branch | 1 |
| Public-tools route group + layout + lang toggle | 2 |
| Single-label form + validation + live preview | 3 |
| Label HTML/CSS + barcode (jsbarcode) + QR (qrcode) | 3 |
| PDF generation (html-to-image + jspdf), single + multi-page | 2 |
| Bulk CSV uploader + papaparse + preview list | 2 |
| Lead-gen banner + post-generation modal + footer CTAs (incl. Darija copy) | 1 |
| FAQ + how-to + format-spec pages (trilingual content) | 1.5 |
| Sitemap, meta tags, schema.org structured data, OG image | 0.5 |
| **Total** | **16** |

Trilingual content writing for FAQ / how-to / format pages may need an additional 1–2 hours if a separate copywriter pass is required (Algerian Darija compliance per `sitedz-tone-dz.md`).

## 12. Testing

### 12.1 Manual smoke tests

- Generate single label with all required fields → PDF downloads → opens cleanly → barcode scans → renders at 100×150mm
- Generate single label with optional fields empty → defaults work, PDF still valid
- Upload CSV with 10 rows → multi-page PDF (10 pages) → each page is a unique label
- Upload malformed CSV (missing required column) → preview shows error, generate button disabled
- Upload CSV with 1 invalid row + 9 valid → 9-page PDF generated, invalid row flagged in preview
- Switch language: AR (RTL), FR (LTR), EN (LTR) → labels and UI all render correctly
- Browser matrix: Chrome desktop, Safari desktop, Chrome mobile, Safari mobile, Firefox

### 12.2 SEO checks

- Lighthouse ≥ 90 on `/yalidine`
- Google Rich Results Test passes for schema.org markup
- `sitemap.xml` validates and includes all 4 new URLs
- Meta tags inspected for each page (title, description, OG, canonical)
- `robots.txt` allows the new paths (already does — no change)

### 12.3 Subdomain check

- `yalidine.sitedz.com` resolves and shows `/yalidine` content
- `yalidine.sitedz.com/faq` resolves to `/yalidine/faq`
- `www.sitedz.com/yalidine` works in parallel (both paths serve same content)

## 13. Rollout

1. Pre-launch: confirm no existing seller has slug `yalidine`; migrate if so
2. Implement v1 in a feature branch
3. QA per section 12
4. Merge to `main`
5. Deploy: `npx convex deploy --yes && git push` (per `CLAUDE.md` deploy rule — no Convex schema changes in v1, but the rule says always run it; safe to run)
6. Verify production: `https://www.sitedz.com/yalidine` + `https://yalidine.sitedz.com`
7. Submit updated sitemap to Google Search Console
8. Share the URL externally (e.g., in marketing posts) to start backlinks

## 14. Success Metrics (4 weeks post-launch)

- Organic search clicks to `/yalidine*` (Google Search Console)
- PDFs generated (tracked via privacy-friendly client-side event → posthog or simple counter ping)
- Click-through rate from tool CTAs to `/signup`
- Signups attributed to `utm_source=yalidine-tool`
- Conversion rate from signup → activated seller

Targets to validate the wedge:
- 500+ tool sessions/month by week 4
- 5%+ CTR from CTA to `/signup`
- 1+ signup per day attributed by week 4

## 15. v2 / Future Work (not in v1)

- Real Yalidine API mode: optional credential paste → real tracking labels
- Per-wilaya SEO pages: `/yalidine/depuis/[wilaya]` (58 hub pages)
- Multi-provider label generators: ZR Express, Procolis, Maystro, Ecotrack formats
- Returns label variants
- Embeddable widget for sellers' own sites
- Email-gated PDF bonus content (e.g., "1000 wilaya-pair fee PDF") if signup conversion underperforms
