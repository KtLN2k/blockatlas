-- A fingerprint of each world file finds the same file under two names, and a
-- closing date lets old reports and messages expire.
ALTER TABLE worlds ADD COLUMN sha256 TEXT NOT NULL DEFAULT '';
CREATE INDEX idx_worlds_sha256 ON worlds(sha256);
ALTER TABLE reports ADD COLUMN closed_at TEXT;
-- Private messages to the owner, from the contact page.
CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  topic TEXT NOT NULL,
  note TEXT NOT NULL,
  contact TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  closed_at TEXT
);
CREATE INDEX idx_messages_status ON messages(status, created_at);
