# Voxely — project context for Claude Code

Owner: Ben Katalan (KtLN2k). English, international product.
Concept: a showcase of real places rebuilt **inside Minecraft**. Every published
build has real in-game screenshots and a world or schematic to download, and is
pinned by real coordinates on a world map.
Roadmap: gallery and map → tours inside builds → one shared world generated
from the real map. The product was first called BlockAtlas; the repository and
the Cloudflare project still carry that name.

## Design rules (do not break)
- Match the approved mockup: warm off-white `#f7f6ec`, deep green `#173d2a`,
  leaf green `#57a639`, white rounded cards, faint grid, light and delicate.
- Wordmark: **Vox** dark and **ely** green, both bold. The name lives only in
  `src/lib/brand.ts`.
- Hero: a real Minecraft build floats on the page with a slow hover and a soft
  shadow. Never a box or card behind it.
- Five main pages: Home, Projects, Map, Upload, Join.
- Mobile first, no sideways scrolling at 320 px.

## Stack
Vite + React + TypeScript, plain CSS in `src/styles.css`. Cloudflare Pages and
Pages Functions (`functions/api`, shared code in `server/`), D1 (`migrations/`),
R2 for files. No heavy frameworks without asking.

## Pictures (hard rule)
No generated voxel or pixel art. Every picture of a build shows a real Minecraft
build that can be downloaded here, and names its builder. The opening builds are
openly licensed releases of other people: `src/data/projects.ts` holds the
credit, `tools/builds/prepare.py` makes the files from pinned commits, and the
licence texts are in `public/licences`. Add one only with real screenshots, a
download and a licence that allows sharing. Globe and map are plain drawings
from `tools/maps`.

## Copyright and the Minecraft name (hard rule)
Never use Mojang or Microsoft logos, official artwork or game files. Screenshots
come from builders. Use the name "Minecraft" only to say what a build was made in
and works with, never as part of our name. Keep the sentence `DISCLAIMER` in the
footer, terms and credits: Mojang's usage guidelines ask for those words.

## Accounts and uploads
Browsing is free without an account. Never store passwords. Uploads need an
account, the approval queue and rate limits. Form and server both require at least
one screenshot, a file that really holds a Minecraft world or schematic
(`src/lib/worldfile.ts`), and the builder's confirmation.

## Working style
Small verified steps. Before a pull request run `npm run build`, `npm test` and
`npm run e2e`. Commit messages in English. Ask Ben before: buying a domain,
paid services, or anything that sends data to third parties.
