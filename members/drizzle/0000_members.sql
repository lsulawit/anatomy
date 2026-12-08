CREATE TABLE members (uid TEXT PRIMARY KEY, email TEXT NOT NULL, joined INTEGER NOT NULL, until_ts INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE TABLE offers (id INTEGER PRIMARY KEY CHECK (id=1), seller TEXT NOT NULL, contact TEXT NOT NULL, payment TEXT NOT NULL, policy TEXT NOT NULL, price INTEGER NOT NULL CHECK(price>0), days INTEGER NOT NULL CHECK(days>0), enabled INTEGER NOT NULL DEFAULT 0);
--> statement-breakpoint
CREATE TABLE orders (id TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES members(uid), price INTEGER NOT NULL, days INTEGER NOT NULL, seller TEXT NOT NULL, contact TEXT NOT NULL, payment TEXT NOT NULL, policy TEXT NOT NULL, created INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','confirmed','cancelled')), resolved INTEGER);
--> statement-breakpoint
CREATE UNIQUE INDEX pending_order_per_member ON orders(uid) WHERE state='pending';
--> statement-breakpoint
CREATE INDEX order_history ON orders(uid,created);
--> statement-breakpoint
CREATE TABLE progress (uid TEXT NOT NULL REFERENCES members(uid), lesson TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY(uid,lesson));
--> statement-breakpoint
CREATE TRIGGER grant_paid_pass AFTER UPDATE OF state ON orders WHEN OLD.state='pending' AND NEW.state='confirmed' BEGIN UPDATE members SET until_ts=max(until_ts,NEW.resolved)+NEW.days*86400 WHERE uid=NEW.uid; END;
