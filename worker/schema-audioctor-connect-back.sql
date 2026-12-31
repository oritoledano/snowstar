-- Audioctor's sign-in without a code to compare (2026-12-31, audioctor-connect.js): what an app that said back: true
-- must bring to its poll, handed only to the browser that signed in. NULL: an app that shows its code. Run once, before
-- the Worker that writes it:
--   npx wrangler d1 execute snowstar-members --remote --file schema-audioctor-connect-back.sql
ALTER TABLE audioctor_connect ADD COLUMN back TEXT;
