# BlockAtlas — project context for Claude Code

Owner: Ben Katalan (KtLN2k). English, international product.
Concept: showcase site where people upload voxel-game recreations of real
places (screenshots, story, builder name) pinned by real coordinates on a
world map. Roadmap: gallery+map → tours inside builds → one shared game
world generated from the real map (Google Maps / OSM data).

## Design rules (do not break)
- Light cream background, green accents, rounded cards, playful but clean.
- Wordmark: **Block** bold dark + Atlas lighter green. Never one weight.
- Floating island hero: gentle up/down hover (~6s), soft shadow,
  NO background box/card behind it — island floats on the page.
- Mobile-first, no horizontal overflow.

## Stack
Vite + React + TypeScript, plain CSS in src/styles.css.
Cloudflare Pages + Pages Functions (functions/api/), D1 (db/schema.sql),
R2 for screenshots. Keep it simple; no heavy frameworks without asking.

## Copyright (hard rule)
Original voxel art + users' own screenshots only. No Minecraft/Mojang
assets, textures, characters, logo, or branding. "Minecraft" may appear
only descriptively (e.g. "built in Minecraft") if Ben approves, never as
the product name or logo. Not affiliated with Mojang/Microsoft.

## Registration plan
Guest browsing free. Builder profile (name/avatar/places). Public launch:
one-tap Google/Apple/magic-link; never store passwords. Uploads require
account + moderation queue + rate limits before public launch.

## Working style
Small verified steps. Run `npm run build` after changes. Commit messages
in English. Ask Ben before: domain purchase, paid services, auth provider,
public launch, anything that sends data to third parties.
