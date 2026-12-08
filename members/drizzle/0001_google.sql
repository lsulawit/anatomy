CREATE TABLE google_config (id INTEGER PRIMARY KEY CHECK(id=1), project TEXT NOT NULL, api_key TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE google_links (identity TEXT PRIMARY KEY, uid TEXT NOT NULL UNIQUE REFERENCES members(uid));
