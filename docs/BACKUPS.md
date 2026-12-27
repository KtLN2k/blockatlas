# Backups

- **Once a day** the site saves the whole database, except sign-in sessions, to
  `backup/<date>.json.gz` in Workers KV and keeps it for 30 days. It also clears
  expired sessions, old counters and unfinished drafts. The first visit of the
  day starts it, or the GitHub job *Daily backup* at 01:17 UTC. The free
  Cloudflare plan allows five scheduled jobs and other projects use them all.
  The owner sees the last run on the Review page.
- **D1 Time Travel** can put the live database back to any minute of the last
  7 days: `npx wrangler d1 time-travel restore voxely --timestamp=...`
- **To restore a nightly copy,** follow the steps at the top of `tools/restore.mjs`.

**If something fails,** GitHub sends an email: *Daily backup* when the copy could not
be made, *Is the site up* when the last copy is more than two days old.

Not covered: the pictures and world files themselves are stored once. All copies
live in the same Cloudflare account, so download one now and then.
