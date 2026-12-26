# BlockAtlas

**Build the world together.** People recreate real streets, landmarks and
hometowns in voxel games, share screenshots and stories, and pin every
project to its real-world coordinates on one shared map.

Later: tours inside the builds, then one large shared game world generated
from the real map.

## Stack
- Vite + React + TypeScript (plain CSS, no framework lock-in)
- Cloudflare Pages (hosting) + Pages Functions (`functions/api/`)
- Cloudflare D1 (projects / users / likes — see `db/schema.sql`)
- Cloudflare R2 (screenshot uploads, planned)

## Run locally
```bash
npm install
npm run dev
npm run build   # typecheck + production build to dist/
```

## Deploy to Cloudflare Pages
1. Push this repo to GitHub (`KtLN2k/blockatlas`).
2. Cloudflare dashboard → Workers & Pages → Create → Pages →
   Connect to Git → select `blockatlas`.
3. Build command: `npm run build` · Output directory: `dist`.
4. Create D1: `npx wrangler d1 create blockatlas`, paste the
   `database_id` into `wrangler.toml`, uncomment the binding, then
   `npx wrangler d1 execute blockatlas --remote --file=db/schema.sql`.
5. Create R2 bucket `blockatlas-uploads` for screenshots and bind as
   `UPLOADS` in Pages settings.
6. Add a custom domain in Pages → Custom domains when ready.

## Pages
Home (floating island hero) · Projects (gallery + search) · Map (pins by
real coordinates) · Upload · Join/Profile (registration plan).

## Copyright guardrails
Original voxel art and builders' own screenshots only. No Minecraft /
Mojang assets, textures, characters, logo or name in branding. BlockAtlas
is an independent community showcase, not affiliated with Mojang/Microsoft.
