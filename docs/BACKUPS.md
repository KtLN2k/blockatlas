# Backups

- **Every night at 01:17 UTC** the Worker `voxely-backup` saves the whole database
  to `backup/<date>.json.gz` in the file storage and keeps it for 30 days. It
  also clears expired sessions, old counters and unfinished drafts.
- **D1 Time Travel** can put the live database back to any minute of the last
  7 days: `npx wrangler d1 time-travel restore voxely --timestamp=...`
- **To restore a nightly copy,** follow the steps at the top of `tools/restore.mjs`.

Not covered: the pictures and world files themselves are stored once. All copies
live in the same Cloudflare account, so download one now and then.
