# Deploying BlockAtlas

## Status (2026-12-26 night)
- Repo: https://github.com/KtLN2k/blockatlas (public, `main`)
- Build: `npm run build` passes (typecheck + Vite).
- Cloudflare: **not connected yet** from Muse, and `blockatlas.pages.dev`
  is an unrelated US-census site — not ours. No DNS was changed, nothing bought.
- Interim live site: GitHub Pages fallback workflow in this repo.

## Cloudflare Pages (the intended home) — Ben, ~3 minutes
1. Cloudflare dashboard → Workers & Pages → Create → Pages →
   Connect to Git → select `KtLN2k/blockatlas`.
2. Build command: `npm run build` · Output directory: `dist`.
3. Deploy. Cloudflare assigns a `*.pages.dev` subdomain (the plain
   `blockatlas.pages.dev` is taken by someone else).
4. Database (makes uploads persist for everyone):
   ```bash
   npx wrangler d1 create blockatlas
   ```
   Paste the `database_id` into `wrangler.toml`, uncomment the binding,
   then:
   ```bash
   npx wrangler d1 execute blockatlas --remote --file=db/schema.sql
   ```
   (Also bind D1 as `DB` in Pages → Settings → Functions if deploying
   through the dashboard.)
5. Screenshots/world files: create R2 bucket `blockatlas-uploads`, bind as
   `UPLOADS`, then wire the upload endpoint (next step in ARCHITECTURE.md).
6. Custom domain: Pages → Custom domains, when Ben chooses one. Do not
   change DNS before that decision.

Alternatively connect Cloudflare to Muse (Connectors → Cloudflare) and
ask באפי to do steps 1–5 via the API.

## GitHub Pages fallback
`.github/workflows/deploy-pages.yml` builds with `VITE_BASE=/blockatlas/`
and deploys to `https://ktln2k.github.io/blockatlas/` on every push to
`main`. Hash routing + browser-local profiles/uploads keep it fully usable
without a backend. Remove the workflow once Cloudflare Pages is live.

## Environment
No secrets needed for the static site. Geocoding uses OpenStreetMap
Nominatim (free; the Pages Function adds caching + a proper User-Agent).
