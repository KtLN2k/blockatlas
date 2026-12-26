PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT UNIQUE, display_name TEXT NOT NULL,
  avatar_color TEXT NOT NULL DEFAULT '#2f9e44', role TEXT NOT NULL DEFAULT 'builder',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id), title TEXT NOT NULL,
  place TEXT NOT NULL, country TEXT NOT NULL, builder_name TEXT NOT NULL,
  lat REAL NOT NULL CHECK(lat BETWEEN -90 AND 90),
  lng REAL NOT NULL CHECK(lng BETWEEN -180 AND 180),
  story TEXT NOT NULL DEFAULT '', image_key TEXT, status TEXT NOT NULL DEFAULT 'published',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS likes (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY(project_id,user_id)
);
CREATE INDEX IF NOT EXISTS idx_projects_geo ON projects(lat,lng);
CREATE INDEX IF NOT EXISTS idx_projects_created ON projects(created_at DESC);
