// The API's SQLite database. It holds only visitors' words and counters, and login sessions; Ben's
// own words live in git (docs/build-plan.md). Step 4 needs sessions and login attempts; the
// Guestbook and the hit counter add their tables in later schema versions.

import { DatabaseSync } from 'node:sqlite';

const SCHEMA_VERSION = 1;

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
  db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  return db;
}
