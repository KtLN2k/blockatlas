# Voxely

**Build the world together.** People recreate real streets, landmarks and
hometowns in voxel games, share screenshots and stories, and pin every project
to its real coordinates on one shared map.

Live: https://blockatlas-k5t.pages.dev

Search any real place, such as *Central Park, New York*. If someone built it,
you see the build. If not, the place is open and waiting for a builder.

## Run it
```bash
npm install
npm run dev        # the pages, without the server functions
npm run build && npm run db:local && npx wrangler pages dev   # everything
npm test           # unit tests, with a real local database
npm run e2e        # browser tests, desktop and phone
```

## How it is built
| Part | Where |
| --- | --- |
| Pages | `src/` (React, TypeScript, plain CSS) |
| Server | `functions/api/` and `server/` (Cloudflare Pages Functions) |
| Database | `migrations/` (Cloudflare D1) |
| Artwork | `tools/art/` (original voxel scenes rendered with Blender) |

Pull requests run every check and get their own preview address with a separate
database. Merging to `main` deploys.

## Artwork and names
All artwork is original. Voxely is an independent community showcase and is not
affiliated with Minecraft, Mojang or Microsoft. Map data © OpenStreetMap
contributors. The coastlines in the globe and world map come from Natural Earth,
which is in the public domain.
