// The API's SQLite database. It holds only visitors' words and counters, and login sessions; Ben's
// own words live in git (docs/build-plan.md). Version 1: sessions and login attempts (step 4).
// Version 2: the Guestbook (api/guestbook.js). Version 3: each entry's wished-for spot (the one
// the visitor was shown while signing). The hit counter adds its tables later.

import { DatabaseSync } from 'node:sqlite';

const SCHEMA_VERSION = 3;

/** Open (creating or upgrading) the database. Use ':memory:' in tests. */
export function openDb(path) {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 3000;
  `);
  const { user_version: version } = db.prepare('PRAGMA user_version').get();
  if (version < 1) {
    db.exec(`
      -- Admin sessions. Only a hash of the cookie's token is stored.
      CREATE TABLE sessions (
        id_hash TEXT PRIMARY KEY,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );
      -- Failed and successful login attempts, for rate limiting. Addresses are stored hashed.
      CREATE TABLE login_attempts (
        ip_hash TEXT NOT NULL,
        at INTEGER NOT NULL,
        ok INTEGER NOT NULL
      );
      CREATE INDEX login_attempts_at ON login_attempts(at);
    `);
  }
  if (version < 2) {
    db.exec(`
      -- Guestbook entries: pending until Ben approves them. Only approved ones are public.
      -- spot: where its knick-knack stands ({ kind, at }, JSON), null when it isn't on the island.
      -- token_hash: the visitor's browser keeps the token, to ask how its entry went.
      -- ip_hash: salted, for the daily limit; blanked after two days.
      CREATE TABLE guestbook (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at INTEGER NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('pending', 'approved')),
        approved_at INTEGER,
        name TEXT NOT NULL,
        site TEXT NOT NULL DEFAULT '',
        place TEXT NOT NULL DEFAULT '',
        message TEXT NOT NULL,
        piece TEXT NOT NULL,
        choices TEXT NOT NULL,
        facing REAL NOT NULL,
        spot TEXT,
        token_hash TEXT NOT NULL,
        ip_hash TEXT NOT NULL DEFAULT ''
      );
      CREATE INDEX guestbook_status ON guestbook(status, id);
      CREATE INDEX guestbook_ip ON guestbook(ip_hash, created_at);
      CREATE UNIQUE INDEX guestbook_token ON guestbook(token_hash);
      -- The island's lobes (JSON), and a version the admin app's approvals must match.
      CREATE TABLE guestbook_island (id INTEGER PRIMARY KEY CHECK (id = 1), lobes TEXT NOT NULL, version INTEGER NOT NULL);
      INSERT INTO guestbook_island (id, lobes, version) VALUES (1, '[]', 0);
      -- Small server settings (the Guestbook's ticket secret).
      CREATE TABLE kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);
    `);
  }
  if (version < 3) {
    // want: the spot the visitor was shown while signing ({ kind, at }, JSON); the admin app gives
    // it to them at approval if it's still free.
    db.exec('ALTER TABLE guestbook ADD COLUMN want TEXT');
  }
  db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  return db;
}
