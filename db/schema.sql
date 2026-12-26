-- BlockAtlas D1 schema.
-- Fresh database:  npx wrangler d1 execute blockatlas --remote --file=db/schema.sql
-- Existing database from the prototype: run the ALTER TABLE lines at the bottom once.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT UNIQUE, display_name TEXT NOT NULL,
  avatar_color TEXT NOT NULL DEFAULT '#2f9e44', bio TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '', role TEXT NOT NULL DEFAULT 'builder',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id), title TEXT NOT NULL,
  place TEXT NOT NULL, country TEXT NOT NULL, builder_name TEXT NOT NULL,
  lat REAL NOT NULL CHECK(lat BETWEEN -90 AND 90),
  lng REAL NOT NULL CHECK(lng BETWEEN -180 AND 180),
  story TEXT NOT NULL DEFAULT '', tag TEXT NOT NULL DEFAULT 'Landmark',
  game TEXT, scale TEXT, download_url TEXT, image_key TEXT,
  images_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'published',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS likes (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY(project_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_projects_geo ON projects(lat, lng);
CREATE INDEX IF NOT EXISTS idx_projects_created ON projects(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_place ON projects(place, country);

-- Migration from the prototype schema (run once, ignore "duplicate column" errors):
-- ALTER TABLE projects ADD COLUMN tag TEXT NOT NULL DEFAULT 'Landmark';
-- ALTER TABLE projects ADD COLUMN game TEXT;
-- ALTER TABLE projects ADD COLUMN scale TEXT;
-- ALTER TABLE projects ADD COLUMN download_url TEXT;
-- ALTER TABLE projects ADD COLUMN images_json TEXT NOT NULL DEFAULT '[]';
-- ALTER TABLE users ADD COLUMN bio TEXT NOT NULL DEFAULT '';
-- ALTER TABLE users ADD COLUMN location TEXT NOT NULL DEFAULT '';
