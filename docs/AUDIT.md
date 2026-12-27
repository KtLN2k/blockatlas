# How to check this site

Everything here can be repeated by anyone with the repository.

| Question | Where to look |
| --- | --- |
| Is the newest version live? | `<meta name="version">` in the page source equals the last commit on `main`. The *Live site* workflow compares them after each deployment |
| Does the live site work? | *Actions → Live site*: Chrome and Safari's engine, light and dark |
| How does it look? | The same run keeps the pictures as the artifact `live-pictures` |
| Does it match the approved design? | `tests/e2e/mockup.spec.ts` measures it, `tests/visual/` holds the approved pictures |
| Were the points of the first-visit audit fixed? | `tests/e2e/first-visit.spec.ts` has a test for each, with the same numbers |
| Is each protection real? | The table in `SECURITY.md` names the test for each |
| Whose builds are these? | `/credits`, `src/data/projects.ts`, `public/licences/`; a unit test compares each download with its fingerprint |
| Is it up right now? | `/api/health` |

Run it all: `npm ci && npm run build && npm test && npm run e2e`

To check by hand what the live site cannot show yet, run it locally:
`npm run db:local`, then
`npx wrangler pages dev --binding GOOGLE_CLIENT_ID=x GOOGLE_CLIENT_SECRET=x`.

## What is not proven or not there

- **Sign-in is not switched on**, so uploading, commenting, claiming and reviewing
  have only been tested on a local copy, never on the live site with a real Google
  account. `docs/SIGN-IN.md` has the steps.
- **No software here can tell** whether a picture was taken inside the game. A
  person decides. Photos with camera data, copies and small pictures are refused.
- **No virus scanner.** Files are looked into, and a reviewer can look up their
  fingerprint.
- **Pictures and world files are stored once.** The nightly backup holds the database.
- **The terms and privacy pages** have not been read by a lawyer, and do not name
  who runs the site or an email address.
- **Safari's engine is slow on the test machine.** Now and then one of its tests
  needs a second run; the log then says "flaky".
