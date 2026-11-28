/* The ledger and the owed list, for the dashboard (General > Owed).
 *
 * What is owed lives as files on Ori's Mac: SNOWSTAR/audioctor/ledger/features (a feature
 * and the platforms, stores and pages it has reached) and SNOWSTAR/contracts/owed (things
 * put off). contracts/push.sh copies them here as one JSON document in ops_ledger. This
 * only reads that copy back, and only to the owner: it names work that is not released.
 *
 *   GET /api/ops/ledger  →  { ledger: {...} | null, pushedAt: ms | null }
 *
 * ledger is null until the table exists and the first push has run, and the page says
 * which of the two is missing instead of drawing an empty table.
 */
const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
});

export async function opsLedger(req, env, user) {
  if (!user || !user.admin) return json({ error: 'forbidden' }, 403);
  let row = null;
  try {
    row = await env.DB.prepare("SELECT json, pushed_at FROM ops_ledger WHERE id = 'snowstar'").first();
  } catch (e) {
    if (/no such table/i.test(String(e && e.message))) return json({ ledger: null, pushedAt: null, missing: 'table' });
    throw e;
  }
  if (!row) return json({ ledger: null, pushedAt: null, missing: 'push' });
  let ledger = null;
  try { ledger = JSON.parse(row.json); } catch { return json({ ledger: null, pushedAt: row.pushed_at, missing: 'push' }); }
  return json({ ledger, pushedAt: row.pushed_at });
}

/* Notes and ideas written on the map, each tied to the thing it was written on
 * (schema-ops-notes.sql). Owner only, like the ledger.
 *
 *   GET  /api/ops/notes                      →  { notes: [{ id, cube, name, kind, text, at }] }   the open ones
 *   POST /api/ops/notes  { cube, name, kind, text }  →  { ok, note }
 *   POST /api/ops/notes  { done: id }                →  { ok }        marked done, never deleted
 */
export async function opsNotes(req, env, user) {
  if (!user || !user.admin) return json({ error: 'forbidden' }, 403);
  try {
    if (req.method === 'GET') {
      const r = await env.DB.prepare('SELECT id, cube, name, kind, text, created_at AS at FROM ops_notes WHERE done_at IS NULL ORDER BY created_at DESC LIMIT 500').all();
      return json({ notes: r.results || [] });
    }
    const b = await req.json().catch(() => ({}));
    if (b.done != null) {
      await env.DB.prepare('UPDATE ops_notes SET done_at = ? WHERE id = ? AND done_at IS NULL').bind(Date.now(), Number(b.done)).run();
      return json({ ok: true });
    }
    const text = String(b.text || '').trim().slice(0, 2000), cube = String(b.cube || '').slice(0, 200), name = String(b.name || '').slice(0, 200);
    const kind = b.kind === 'idea' ? 'idea' : 'note', at = Date.now();
    if (!text || !cube) return json({ error: 'a note needs its text and the thing it is about' }, 400);
    const r = await env.DB.prepare('INSERT INTO ops_notes (cube, name, kind, text, created_at) VALUES (?, ?, ?, ?, ?)').bind(cube, name, kind, text, at).run();
    return json({ ok: true, note: { id: r.meta && r.meta.last_row_id, cube, name, kind, text, at } });
  } catch (e) {
    if (/no such table/i.test(String(e && e.message))) return json({ notes: [], missing: 'table' });
    throw e;
  }
}
