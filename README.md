# GROUND TWO

**The world, built together.**
They build the world. GROUND TWO discovers the world being built.

GROUND TWO is an open platform, not a server and not a game. People rebuild real streets, landmarks and
hometowns inside Minecraft. Every build has screenshots from the game and a world
or schematic to download, and stands at its real coordinates on one shared map.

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
| Opening builds | `src/data/projects.ts`, prepared by `tools/builds/prepare.py` |
| Globe and small map | `tools/maps/` |

Pull requests run every check and get their own preview address with a separate
database. Merging to `main` deploys.

## Builds and licences
The site opened with four Minecraft builds that their builders published under
open licences. Their files keep those licences, and `public/licences` holds the texts.

| Build | By | Licence |
| --- | --- | --- |
| [Shenzhen Middle School](https://github.com/ethernoy/FORMS) | Zicong Su, Yizhou Pan and contributors | MIT |
| [BUPT Xitucheng campus, Beijing](https://github.com/tanjian1998/bupt_minecraft) | MC-BUPT team | GPL-3.0 |
| [School of Applied Arts, Sofia](https://github.com/ergeorgiev/minecraft-schematics-world-structures) | Eduard Georgiev | MIT |
| [Li Wenzheng Library, Nanjing](https://github.com/Luciferbobo/Minecraft_SEU) | SEU Minecraft team | Apache-2.0 |

GROUND TWO is an independent platform. It is not affiliated with, endorsed by or
connected to Mojang, Microsoft or Minecraft.

NOT AN OFFICIAL MINECRAFT SERVICE. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR
MICROSOFT. Map data © OpenStreetMap contributors. Coastlines come from Natural
Earth, which is in the public domain.
