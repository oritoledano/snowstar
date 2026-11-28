-- Notes and ideas Ori writes on the dashboard's map (Audioctor > Map 3D), each tied to
-- the thing it was written on.
--
-- Unlike ops_ledger, this is not a copy of files: it is written from the dashboard, so D1
-- holds the only one. A note is never deleted, it is marked done.
--
--   npx wrangler d1 execute snowstar-members --remote --file schema-ops-notes.sql
CREATE TABLE IF NOT EXISTS ops_notes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  cube       TEXT NOT NULL,        -- the map's key for the thing: 'team:Marketing', 'step:Subtitles', 'part:whisper'
  name       TEXT NOT NULL,        -- what it was called when the note was written, for reading it back without the map
  kind       TEXT NOT NULL,        -- 'note' | 'idea'
  text       TEXT NOT NULL,
  created_at INTEGER NOT NULL,     -- ms
  done_at    INTEGER               -- ms, or NULL while it is open
);
CREATE INDEX IF NOT EXISTS ops_notes_open ON ops_notes (done_at, cube);
