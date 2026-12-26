# BlockAtlas

**Build the world together.** People recreate real streets, landmarks and
hometowns in voxel games, share screenshots and stories, and pin every
project to its real-world coordinates on one shared map.

Search any real place (try *Central Park, New York*): if someone built it,
you see the build, its builder, photos and download. If not, the place is
**open** — and the first builder to upload it claims the spot.

Later: tours inside the builds, then one large shared game world generated
from the real map.

## What works today
- **Real place search** — OpenStreetMap/Nominatim geocoding with real
  coordinates; built places show their projects, unbuilt places show an
  "open place" page inviting the first build.
- **Projects gallery** — filter, tag chips, sort, likes, project pages with
  screenshot gallery (original voxel artwork until builders upload photos),
  builder profile, facts (game, scale, coordinates) and a real map pin.
- **World map** — Leaflet + OpenStreetMap tiles, a pin per project.
- **Upload** — place search pins the coordinates, up to 6 screenshots
  (downscaled in-browser), story, category, game/scale, optional world-file
  download link. Publishes instantly; saves to D1 when bound, otherwise to
  the browser.
- **Builder profiles** — name, bio, location, avatar colour; profile pages
  list the builder's places. Prototype profiles live in the browser until
  verified sign-in (Google/Apple/magic-link) launches — no passwords stored.
- **Downloads** — builders can link a world/schematic file
  (.zip world folder, .mcworld, .schem/.litematic); every project also
  downloads a BlockAtlas project pack (JSON manifest + visit instructions).

Seed projects are labelled **Demo** content until real builders upload.

## Stack
- Vite + React + TypeScript (plain CSS), Leaflet for the map
- Cloudflare Pages (hosting) + Pages Functions (`functions/api/`)
  - `GET /api/geocode?q=` — cached Nominatim proxy
  - `GET/POST /api/projects` — D1-backed when bound
- Cloudflare D1 (projects / users / likes — see `db/schema.sql`)
- Cloudflare R2 (screenshot + world-file hosting, planned)

## Run locally
```bash
npm install
npm run dev
npm run build   # typecheck + production build to dist/
```

## Deploy
See `docs/DEPLOY.md`. Short version: Cloudflare Pages connected to this
repo (build `npm run build`, output `dist`), then bind D1/R2. Until then a
GitHub Pages fallback workflow (`.github/workflows/deploy-pages.yml`)
publishes the same build. Note: `blockatlas.pages.dev` belongs to an
unrelated census project — Ben's Pages project will get a different
subdomain (e.g. `blockatlas-xyz.pages.dev`) or a custom domain.

## Copyright guardrails
Original voxel art and builders' own screenshots only. No Minecraft /
Mojang assets, textures, characters, logo or name in branding. BlockAtlas
is an independent community showcase, not affiliated with Mojang/Microsoft.
Map data © OpenStreetMap contributors.
