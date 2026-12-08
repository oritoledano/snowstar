-- Audioctor's devices (2026-12-08, Ori: the licence goes by the account, as on the iPhone; tell an iPhone from a Mac, a
-- PC and an Android). Which kind of device each one is, what it calls itself, when it was last heard from: for the
-- devices page (apps/audioctor-unlock.html) and the dashboard (Audioctor › Keys). Run once, before the Worker that
-- writes them (audioctor-connect.js platformOf, audioctor.js seen):
--   npx wrangler d1 execute snowstar-members --remote --file schema-audioctor-devices.sql
ALTER TABLE audioctor_connect ADD COLUMN platform TEXT;          -- mac | windows | ios | android | NULL (not known)
ALTER TABLE audioctor_activations ADD COLUMN platform TEXT;      -- the same; NULL for a key asked for by machine ID
ALTER TABLE audioctor_activations ADD COLUMN device_name TEXT;   -- what it calls itself ("Ori's MacBook Pro", "iPhone")
ALTER TABLE audioctor_activations ADD COLUMN seen_at INTEGER;    -- the last sign-in or key refresh (seconds)
