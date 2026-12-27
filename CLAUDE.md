# GROUND TWO — project context for Claude Code

Owner: Ben Katalan (KtLN2k). English, international product.
Concept: a showcase of real places rebuilt **inside Minecraft**. Every published
build has real in-game screenshots and a world or schematic to download, and is
pinned by real coordinates on a world map.
Positioning: an **open discovery platform**. Anyone can upload a Minecraft build of
a real place, find builds on a map, see builder and pictures, download the world,
and claim places nobody has built. Not a server, not a game, not a building
project such as BuildTheEarth (one shared 1:1 project with regional teams and
servers). Describe BuildTheEarth fairly and never as "closed": anyone can join it.
Roadmap: gallery and map → tours inside builds → one shared world generated
from the real map. 
Name: **GROUND TWO**, chosen by Ben on 27 December 2026. Main tagline "The world,
built together."; second line "Real places. Built again." Earlier names were
BlockAtlas, Voxely and Mapwove. Name, taglines and slogan live only in
`src/lib/brand.ts`, and a test checks that. To rename: change that file, run
`npm run brand`, and update this heading and the README. Never put the name into
other files, cookies, storage keys or databases. The repository, the Cloudflare
project and the live address say `blockatlas`, the databases `voxely`; renaming
those would break links or need a move. Do not buy a domain.

## Design rules (do not break)
- Match the approved mockup: warm off-white `#f7f6ec`, deep green `#173d2a`,
  leaf green `#57a639`, white rounded cards, faint grid, light and delicate.
- Wordmark: GROUND dark, TWO in the lighter leaf green, both bold (`src/lib/brand.ts`).
- The design is light in every setting (`color-scheme: only light`). Decoration behind
  text uses light colours only: no dark masks and no low-opacity dark layers, because some
  browsers draw those as solid blocks. `tests/e2e/colours.spec.ts` checks the painted pixels.
- Hero: a real Minecraft build floats on the page with a slow hover and a soft
  shadow. Never a box or card behind it.
- Motion (`src/lib/motion.ts`): featured cards take turns, parts rise into view, the hero
  leans a little after the mouse. Move only transform, translate and opacity. Nothing is
  hidden before the first scroll. Honour prefers-reduced-motion, and keep the pause button.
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
footer, terms and credits: Mojang's usage guidelines ask for those words. `INDEPENDENT`
says the same in plain words: footer, About, questions, terms and upload form.

## Accounts and uploads
Browsing is free without an account. Never store passwords. Uploads need an
account, the approval queue and rate limits. Form and server both require at least
one screenshot, a file that really holds a Minecraft world or schematic
(`src/lib/worldfile.ts`), and the builder's confirmation.

No automatic check can tell that a picture comes from the game; a person decides that.
Drafts are the only state that accepts files, and the insert itself checks it: nothing
may reach a project after a person has reviewed it. Moderators never decide on their own work.
Never say a place is unbuilt when the lookup failed.

## Open to everyone, but controlled
Browsing, searching and downloading never need an account. Uploading, commenting, liking
and claiming need one tap with Google: no form, no password, a plain name to start with.
The rules people read are on `/rules`; keep them in step with the code.
- `server/trust.ts`: a builder with 3 approved builds and no removal publishes at once, up
  to 3 a day, and only when the automatic checks found nothing. Everything else waits.
- `server/geocode.ts` `checkSpot`: the pin must stand where OpenStreetMap has the place.
- `server/words.ts`: no links or rude words in names and comments. In a project they only
  send it to a person, because real places can have odd names.
- A claim never locks a place. A first comment waits for a person.

## Later: servers
`docs/ARCHITECTURE.md` says how our own servers could plug in. Do not build them
until Ben asks.

## Working style
Small verified steps. Before a pull request run `npm run build`, `npm test` and
`npm run e2e`. Commit messages in English. Ask Ben before: buying a domain,
paid services, or anything that sends data to third parties.
