-- Page counts and page errors, per day. Nothing about who the visitor was.
CREATE TABLE page_counts (day TEXT NOT NULL, page TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (day, page));
CREATE TABLE page_errors (day TEXT NOT NULL, page TEXT NOT NULL, message TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (day, page, message));
-- When a repeating job last ran, so that many visitors start it only once.
CREATE TABLE chores (name TEXT PRIMARY KEY, last INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '');
