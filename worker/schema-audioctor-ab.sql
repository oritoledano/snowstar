-- ═══════════ Audioctor: tests (A/B) and the first steps of a new copy (2026-12-31, src/audioctor/audioctor-ab.js) ═══════════
--
-- Ori, 2026-12-31: what happens after somebody downloads the app, and changes tried against each other, in our own
-- dashboard. `install` is the random id the usage counts already send (audioctor_usage_installs), from no hardware and no
-- account. An event is kept once per copy, the first time it happened, so a copy is at most about a dozen small rows for
-- good, however often it is used. No file name, no sound, no words, no address: Cloudflare's country on the first open.
-- WITHOUT ROWID: the primary key is the table, so a row is one written row (D1 bills an index as another).
-- Kept 24 months like the usage counts: src/shared/retention.js.
--
-- Apply once:  npx wrangler d1 execute snowstar-members --remote --file=schema-audioctor-ab.sql

-- one row per copy per event: the first time only
CREATE TABLE IF NOT EXISTS audioctor_ab_events (
  install     TEXT NOT NULL,               -- 32 hex, random, made by the app
  event       TEXT NOT NULL,               -- first_open, first_file, ... (EVENTS in audioctor-ab.js)
  app         TEXT NOT NULL,               -- mac | mac-store | win | ios | android
  version     TEXT,
  detail      TEXT,                        -- one short word: first_open new/update, trial_started yearly/monthly
  country     TEXT,                        -- Cloudflare's, on first_open only
  at          INTEGER NOT NULL,            -- seconds, by our clock (the app says how long ago, never its own time)
  received_at INTEGER NOT NULL,
  PRIMARY KEY (install, event)
) WITHOUT ROWID;
-- the new copies of a period, without reading the whole table (one more written row per copy, only its first open)
CREATE INDEX IF NOT EXISTS audioctor_ab_opens ON audioctor_ab_events (at) WHERE event = 'first_open';

-- the tests. A running test is never edited: it is stopped, or one of its versions goes to everybody.
CREATE TABLE IF NOT EXISTS audioctor_ab_tests (
  key         TEXT PRIMARY KEY,            -- what the app asks for: 'plans-first'
  name        TEXT NOT NULL,
  why         TEXT,                        -- because..., we believe..., we will know when...
  status      TEXT NOT NULL DEFAULT 'draft', -- draft | running | stopped (all get a) | shipped (all get the winner)
  variants    TEXT NOT NULL,               -- JSON [{"key":"a","name":"Monthly first","weight":50}, ...]; a is today's
  apps        TEXT NOT NULL,               -- JSON ["ios"]
  min_version TEXT,                        -- the first version that has the code for it
  audience    TEXT NOT NULL DEFAULT 'new', -- new: copies first opened after the test began | all
  share       INTEGER NOT NULL DEFAULT 100,-- percent of copies in the test; the rest see a and are not counted
  goal        TEXT NOT NULL,               -- the one event that decides
  window_days INTEGER NOT NULL DEFAULT 7,  -- the goal counts within this many days of seeing the version
  baseline    REAL NOT NULL,               -- today's rate, 0..1 (planned)
  lift        REAL NOT NULL,               -- the smallest change worth finding, relative: 0.5 = half as many again
  alpha       REAL NOT NULL DEFAULT 0.05,  -- 0.05 careful, 0.2 quick (one false winner in five when nothing changed)
  per_arm     INTEGER NOT NULL,            -- copies each version needs, worked out when the test was made
  winner      TEXT,
  created_at  INTEGER NOT NULL,
  started_at  INTEGER,
  ended_at    INTEGER
);

-- one row per copy per test: the version it was shown, the first time
CREATE TABLE IF NOT EXISTS audioctor_ab_shown (
  test        TEXT NOT NULL,
  install     TEXT NOT NULL,
  variant     TEXT NOT NULL,
  app         TEXT NOT NULL,
  version     TEXT,
  off         INTEGER NOT NULL DEFAULT 0,  -- 1: not the version our own count gives this copy (a bug in an app)
  at          INTEGER NOT NULL,
  received_at INTEGER NOT NULL,
  PRIMARY KEY (test, install)
) WITHOUT ROWID;
