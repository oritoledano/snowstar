-- ═══════════ Audioctor: a gift link (2026-12-14, worker/src/audioctor/audioctor-gift.js) ═══════════
--
-- Ori, 2026-12-14: a creator (Shayna) is to get a free plan, and he cannot keep asking people for their email to give
-- one. A code he makes in the dashboard (Audioctor › App › Give), sent as a link: the person opens it on the site,
-- makes an account or signs in (email, Google or Facebook) and takes the plan. It lands as the same record the email
-- Give makes (an entitlement, source 'comp'), so every app's Sign in picks it up with no change.
--
-- Never entered inside the iPhone app, nor on the connect page it opens (App Review 3.1.1): the site only.
--
-- Apply once:  npx wrangler d1 execute snowstar-members --remote --file=schema-audioctor-gift-codes.sql

CREATE TABLE IF NOT EXISTS audioctor_gift_codes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  code        TEXT NOT NULL UNIQUE,         -- XXXXX-XXXXX, no 0/O 1/I: the link carries it, a person may type it
  months      INTEGER NOT NULL,             -- the plan each use gives: 1 to 36 months from the day it is taken
  max_uses    INTEGER NOT NULL DEFAULT 1,   -- how many accounts may take it (1 to 1000); never unlimited
  used        INTEGER NOT NULL DEFAULT 0,
  note        TEXT,                         -- who it is for; only the dashboard shows it
  expires_at  INTEGER,                      -- the link stops working then (seconds); NULL = until used up or ended
  active      INTEGER NOT NULL DEFAULT 1,   -- 0 = ended by hand: the plans already taken keep running
  created_by  TEXT,
  created_at  INTEGER NOT NULL,
  ended_at    INTEGER
);

-- one row per account that took a code: an account takes a code once
CREATE TABLE IF NOT EXISTS audioctor_gift_redemptions (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  code_id        INTEGER NOT NULL REFERENCES audioctor_gift_codes(id),
  user_id        TEXT NOT NULL,
  email          TEXT NOT NULL,
  entitlement_id INTEGER,
  created_at     INTEGER NOT NULL,
  UNIQUE (code_id, user_id)
);
CREATE INDEX IF NOT EXISTS audioctor_gift_redemptions_code ON audioctor_gift_redemptions (code_id);
