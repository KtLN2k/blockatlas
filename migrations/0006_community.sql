-- What the automatic checks noticed, and whether a trusted builder published it alone.
ALTER TABLE projects ADD COLUMN flags TEXT NOT NULL DEFAULT '[]';
ALTER TABLE projects ADD COLUMN auto INTEGER NOT NULL DEFAULT 0;
ALTER TABLE images ADD COLUMN sha256 TEXT NOT NULL DEFAULT '';
CREATE INDEX idx_images_sha256 ON images(sha256);
-- Times a published place was taken down. Kept even when the builder deletes the place.
ALTER TABLE users ADD COLUMN strikes INTEGER NOT NULL DEFAULT 0;
-- project_id can also be one of the builds we opened with, so it has no reference.
CREATE TABLE comments (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'visible', 'removed')),
  reports INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_comments_project ON comments(project_id, status, created_at);
CREATE INDEX idx_comments_user ON comments(user_id, created_at);
CREATE INDEX idx_comments_queue ON comments(status, reports);
-- "I am building this." Shows who is at work, never locks a place, and runs out.
CREATE TABLE claims (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  place TEXT NOT NULL,
  country TEXT NOT NULL,
  lat REAL NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng REAL NOT NULL CHECK (lng BETWEEN -180 AND 180),
  osm TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);
CREATE INDEX idx_claims_user ON claims(user_id);
CREATE INDEX idx_claims_lat ON claims(lat);
