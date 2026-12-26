# Architecture & roadmap

## Now (prototype in this repo)
Static React app, seed projects in `src/data/projects.ts`, stylized map
with coordinate pins, upload form (not yet persisted), Join page with the
registration plan. `functions/api/projects.ts` implements GET/POST against
D1 once bound; without the binding it returns seed-mode notes.

## Phase 1 — real showcase
- D1 bound, projects from API, seed the 4 featured places.
- R2 screenshot upload with image resizing + moderation queue.
- Real map tiles (OpenStreetMap first — free; Google Maps later if needed),
  pin clustering, search by place.
- Auth: Google/Apple/magic-link. Roles: guest / builder / moderator.

## Phase 2 — tours
- Project pages with galleries, build details, download/world links where
  builders allow, comments, likes, follows.
- Guided tours: curated routes across the map ("Old ports of the Med").

## Phase 3 — one shared world
- Generate terrain/streets from real map data (OSM), place approved builds
  at real coordinates in a shared voxel server/world.
- Plots & permissions per builder/city, anti-vandalism, version history.
- Events, quests, school/city worlds.

## Costs to watch
Pages/D1/R2 free tiers cover early stage. Map tiles and auth are the first
paid decisions — ask Ben before enabling paid tiers.
