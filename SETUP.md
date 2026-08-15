# SiteDZ — fork setup checklist

Forked from the ma5zani codebase. **Fresh git history** (the ma5zani history contained a
committed gateway secret and is deliberately not carried over).

Nothing in this repo can deploy until you complete Phase 1 and flip the CI gate.

---

## Safety state (already applied)

| Guard | Where | Effect |
|---|---|---|
| `routes: []` | `wrangler.jsonc` | `wrangler deploy` cannot claim any hostname, so it can never take over the ma5zani worker |
| Blank `vars` | `wrangler.jsonc` | No ma5zani Convex/R2 credentials present |
| `if: vars.DEPLOY_ENABLED == 'true'` | `.github/workflows/deploy.yml` | CI does nothing until you explicitly enable it |
| Config preflight | `.github/workflows/deploy.yml` | Build **fails** if config points at a ma5zani Convex deployment |
| No `.env*` files | — | Not copied from ma5zani. `npx convex deploy` has no deployment configured, so it will prompt instead of hitting ma5zani prod |
| Meta Pixel has no fallback | `lib/meta-pixel.ts` | Unset pixel disables tracking rather than firing at ma5zani's pixel |

**Do not run `npx convex deploy` until Phase 1.2 is done** — it targets whatever deployment is configured.

---

## Phase 1 — provision (you)

### 1.1 GitHub
- Create empty repo `autonomyowner/sitedz`
- `git remote add origin https://github.com/autonomyowner/sitedz.git && git push -u origin main`

### 1.2 Convex
- New project at dashboard.convex.dev (do **not** reuse `colorless-cricket-513`)
- `npx convex dev` → links a dev deployment, writes `.env.local`
- `npx convex deploy` → prints prod URL
- Set Convex env vars: `BETTER_AUTH_SECRET`, `SITE_URL=https://www.sitedz.com`,
  `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY`, `OPENROUTER_API_KEY`,
  `ADMIN_EMAILS`, `INTERNAL_API_SECRET`

### 1.3 Cloudflare
- Add zone `sitedz.com` → copy **Zone ID** → `wrangler.jsonc` `CLOUDFLARE_ZONE_ID`
- Create R2 bucket `sitedz` + access key/secret
- Deploy `infra/cdn-worker` for `cdn.sitedz.com` (see the CDN worker note in `CLAUDE.md` —
  the app's wildcard route beats R2 custom domains, so the dedicated worker is required)
- Fill the `vars` block in `wrangler.jsonc`
- Set secrets: `npx wrangler secret put R2_ACCESS_KEY_ID` (and `R2_SECRET_ACCESS_KEY`,
  `OPENROUTER_API_KEY`, `CARTESIA_API_KEY`, `RUNWARE_API_KEY`,
  `CLOUDFLARE_CUSTOM_HOSTNAME_API_TOKEN`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`)
- Restore the routes in `wrangler.jsonc` **only after** the zone exists:
  ```jsonc
  "routes": [
    { "pattern": "www.sitedz.com", "custom_domain": true },
    { "pattern": "sitedz.com", "custom_domain": true },
    { "pattern": "*.sitedz.com/*", "zone_name": "sitedz.com" }
  ]
  ```

### 1.4 Third-party
- **Telegram**: new bot via @BotFather → handle must match `CONTACT.telegramBot` in `lib/brand.ts`
  → set webhook to `https://www.sitedz.com/api/telegram/webhook`
- **Resend**: verify `sitedz.com` so `orders@sitedz.com` can send
- **Google OAuth**: new client, redirect URIs for `www.sitedz.com`
- **Meta**: new Pixel → `NEXT_PUBLIC_META_PIXEL_ID` (do NOT reuse ma5zani's)

### 1.5 Enable CI
GitHub → Settings → Secrets and variables → Actions:
- **Variables**: `DEPLOY_ENABLED=true`, `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_SITE_URL`,
  `CONVEX_SITE_URL`, `NEXT_PUBLIC_R2_PUBLIC_URL`, `CONVEX_DEPLOYMENT`
- **Secrets**: `CLOUDFLARE_API_TOKEN`, `CONVEX_DEPLOY_KEY`

---

## Phase 2 — review inherited values

`lib/brand.ts` centralizes brand + business identity. Every value marked `INHERITED`
came from ma5zani — confirm or replace:

| Value | Risk if left as-is |
|---|---|
| `CONTACT.whatsapp` / `phoneSecondary` | Probably fine (same owner) — confirm |
| `PAYMENT.baridimob` | **SiteDZ revenue lands in the ma5zani account** |
| `ANALYTICS.metaPixelId` | Defaults to empty (safe). Set a NEW pixel |
| `COLORS` | Still ma5zani's palette — change for visual differentiation |

---

## Phase 3 — verify before going live

```bash
npm install
npx tsc --noEmit          # passes clean as of the fork
npm run build
npx convex dev            # confirm it targets the SITEDZ deployment, not ma5zani
npm run preview           # wrangler dev on the Workers runtime
```

Only after preview looks right: restore `routes`, set `DEPLOY_ENABLED=true`, push.

---

## Known carry-overs still to customize

- **UI is still ma5zani's design** — palette, logo (`public/logo.png`), hero imagery
- `public/*.png` favicons/app icons are ma5zani's
- `CLAUDE.md` still documents ma5zani infra in places; update as you diverge
- `docs/` contains ma5zani planning docs referencing its Convex deployments
