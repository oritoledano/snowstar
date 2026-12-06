-- ═══════════ Audioctor: how the apps are used (2026-12-05, worker/src/audioctor/audioctor-usage.js) ═══════════
--
-- Ori, 2026-12-05: "I want to see who downloaded, who uses it, when, how many files were opened and exported, which
-- tools were used". Every Audioctor app (Mac from the site, Mac App Store, Windows, iPhone, Android) sends, once a
-- day, its counts per day. Nothing about what is in a file: no file name, no sound, no text.
--
-- `install` is a random id the app makes the first time it opens (32 hex), from no hardware and no account. A Mac from
-- the site also sends the machine hash its update check already sends (audioctor_installs), so the dashboard can show
-- the account a Mac signed in with; the store builds send none (their App Privacy answer: not linked to you).
-- Kept 24 months (Ori, 2026-12-06): src/shared/retention.js deletes a day row 24 months after it arrived, and a copy
-- unseen for 24 months. privacy.html, "How long we keep it", says the same.
--
-- Apply once:  npx wrangler d1 execute snowstar-members --remote --file=schema-audioctor-usage.sql

-- one row per app copy
CREATE TABLE IF NOT EXISTS audioctor_usage_installs (
  install      TEXT PRIMARY KEY,           -- 32 hex, random, made by the app
  app          TEXT NOT NULL,              -- mac | mac-store | win | ios | android
  first_seen   INTEGER NOT NULL,           -- seconds: the first ping
  last_seen    INTEGER NOT NULL,           -- seconds: the latest ping
  first_day    TEXT,                       -- the earliest day it reported (its own clock, YYYY-MM-DD)
  version      TEXT,
  os           TEXT,
  arch         TEXT,
  plan         TEXT,                       -- free | year | monthly | store | ... as the app knows itself
  lang         TEXT,                       -- the app's language (he, en, ...)
  country      TEXT,                       -- Cloudflare's, from the ping; the address itself is never kept
  machine_hash TEXT,                       -- Mac from the site only: the same 16 hex as audioctor_installs
  pings        INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS audioctor_usage_installs_first ON audioctor_usage_installs (first_seen);
CREATE INDEX IF NOT EXISTS audioctor_usage_installs_last ON audioctor_usage_installs (last_seen);

-- one row per copy per day: what the app counted that day (a later ping for the same day replaces it)
CREATE TABLE IF NOT EXISTS audioctor_usage_days (
  install      TEXT NOT NULL,
  day          TEXT NOT NULL,              -- YYYY-MM-DD, the app's own day
  app          TEXT NOT NULL,
  version      TEXT,
  plan         TEXT,
  sessions     INTEGER NOT NULL DEFAULT 0, -- times the app was opened
  minutes      INTEGER NOT NULL DEFAULT 0, -- minutes it was open and in front
  opened       INTEGER NOT NULL DEFAULT 0, -- files opened (audio or video)
  opened_sec   INTEGER NOT NULL DEFAULT 0, -- their length together, seconds
  exported     INTEGER NOT NULL DEFAULT 0, -- files exported (every kind)
  exported_sec INTEGER NOT NULL DEFAULT 0,
  tools        TEXT,                       -- JSON {tool: files it was used on that day}
  received_at  INTEGER NOT NULL,
  PRIMARY KEY (install, day)
);
CREATE INDEX IF NOT EXISTS audioctor_usage_days_day ON audioctor_usage_days (day);
