# How Voxely is deployed

- Cloudflare Pages project `blockatlas` builds every push: `main` goes live, pull
  requests get their own preview address with a separate database and storage.
- Database changes are files in `migrations/`. Apply them **before** merging:
  `npx wrangler d1 migrations apply voxely --remote`, and for previews
  `npx wrangler d1 migrations apply voxely-preview --remote --env preview`.
- The nightly backup is its own Worker: `npx wrangler deploy -c workers/backup/wrangler.toml`.
- `ktln2k.github.io/blockatlas` only forwards to the live address.

## Moving to your own domain
Add it under Workers & Pages → blockatlas → Custom domains. Then change the
address in `index.html`, `public/robots.txt` and `tools/redirect/index.html`,
and add the new sign-in address in Google (see `SIGN-IN.md`).

## Turning on R2
Enable R2 in the dashboard, create a bucket, and bind it as `FILES` in
`wrangler.toml`. New files go there and world files may be up to 50 MB. Copy the
existing files over first, because the server then reads only from R2.
