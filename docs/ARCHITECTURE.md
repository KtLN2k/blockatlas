# How it fits together

```
browser ── Cloudflare Pages ── static files (dist/)
                 └─ Pages Functions (functions/) ── server/ (shared code)
                        ├─ D1    accounts, projects, reports, counters
                        ├─ KV    pictures, worlds, nightly backups (or R2, when bound)
                        └─ OpenStreetMap Nominatim, through one shared queue
```

- `src/` is the site, `functions/` the addresses, `server/` what they share.
  `src/data/projects.ts` and `src/lib/worldfile.ts` are used by both sides, so
  the form and the server follow the same rules.
- A project moves `draft → pending → published`, or `pending → rejected → draft`.
  `removed` is final and deletes its files. Pictures and worlds can only be
  added while it is a draft; the insert itself checks that.
- On submit, `server/trust.ts` collects notes (copies, links, rude words, a pin that
  could not be checked). With no notes and a trusted builder it is published, otherwise
  the notes go to the reviewer.
- `functions/api/_middleware.ts` runs before every call: own-site check, session,
  headers, error log.
- The public list is stored for 30 seconds at each Cloudflare location.
- `/api/health` tells whether database, files and backup work. It is asked every
  four hours (`uptime.yml`) and after each deployment (`live.yml`).

# Later: our own Minecraft servers

Nothing of this is built. It is written down so that today's choices do not get
in its way.

**What is ready**
- Each project has a stable id, real coordinates, a scale, an edition and one
  file with a stable id and SHA-256. That is all a server needs to load a build.
- Files are read through `server/files.ts` only, so moving to R2, which a server
  could read directly, changes one file.
- Accounts do not depend on Minecraft. A linked game account would be a new table.

**How it would plug in**
1. A Minecraft server cannot run on Cloudflare Pages. It needs its own machine and
   a small service next to it. That service calls this site, never the reverse,
   with a key of its own that can only read published builds.
2. New tables, without touching the present ones: `servers` (address, edition,
   version, state), `visits` (project, server, state) and `game_accounts`.
3. New addresses under `/api/server/*` with their own middleware for that key.
4. In the site: one more button on the project page, shown only when a server is
   ready for that build.

**To decide first**
- Cost: always on, or started per visit.
- Safety: a world can hold command blocks and data packs. Uploaded worlds must run
  with commands off, on a machine that holds nothing else.
- Rules: Mojang's usage guidelines for servers, moderation of chat, and young players.
