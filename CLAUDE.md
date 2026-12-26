# Voxely — project context for Claude Code

Owner: Ben Katalan (KtLN2k). English, international product.
Concept: a showcase where people upload voxel-game recreations of real places
(screenshots, story, builder name), pinned by real coordinates on a world map.
Roadmap: gallery and map → tours inside builds → one shared world generated
from the real map. The product was first called BlockAtlas; the repository and
the Cloudflare project still carry that name.

## Design rules (do not break)
- Match the approved mockup: warm off-white `#f7f6ec`, deep green `#173d2a`,
  leaf green `#57a639`, white rounded cards, faint grid, light and delicate.
- Wordmark: **Vox** dark and **ely** green, both bold. The name lives only in
  `src/lib/brand.ts`.
- Hero: the voxel island floats on the page with a slow hover and a soft
  shadow. Never a box or card behind it.
- Five main pages: Home, Projects, Map, Upload, Join.
- Mobile first, no sideways scrolling at 320 px.

## Stack
Vite + React + TypeScript, plain CSS in `src/styles.css`. Cloudflare Pages and
Pages Functions (`functions/api`, shared code in `server/`), D1 (`migrations/`),
R2 for files. No heavy frameworks without asking.

## Artwork
Every picture is original and rendered by the scripts in `tools/art`.

## Copyright (hard rule)
Original voxel art and builders' own screenshots only. No Minecraft or Mojang
assets, textures, characters, logo or branding. "Minecraft" appears only
descriptively, as the game a build was made in. Not affiliated with
Mojang or Microsoft.

## Accounts and uploads
Browsing is free without an account. Never store passwords. Uploads need an
account, the approval queue and rate limits.

## Working style
Small verified steps. Before a pull request run `npm run build`, `npm test` and
`npm run e2e`. Commit messages in English. Ask Ben before: buying a domain,
paid services, or anything that sends data to third parties.
