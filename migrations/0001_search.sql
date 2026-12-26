-- Place search: cached OpenStreetMap answers and shared rate limits.
CREATE TABLE geocode_cache (
  query TEXT PRIMARY KEY,
  results TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE rate_limits (
  key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL
);
CREATE TABLE daily_salts (day TEXT PRIMARY KEY, salt TEXT NOT NULL);
