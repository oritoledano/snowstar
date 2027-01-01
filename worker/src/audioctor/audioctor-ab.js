/* Audioctor: tests (A/B) and a new copy's first steps (2026-12-31).
 *
 * Ori, 2026-12-31: what happens in the apps people download, and changes tried against each other, in our dashboard.
 *
 *   POST /audioctor/ab         every app: at launch, and when it is left with something new to tell. No cookie.
 *        {v:1, app, install, version, events:[{e, ago, d?}], shown:[{k, v, ago}]}
 *        `ago`: seconds since it happened, by the device; the time kept is ours, so a wrong clock harms nothing.
 *        An event or a test's version is kept once per copy (the first), so sending again is harmless.
 *        -> {ok, tests:[{k, w:[["a",50],["b",50]], share, aud, ago, win?}]}   what this app and version should run
 *   GET  /audioctor/ab/admin   the dashboard (admin): the funnel, every test with its numbers and what they allow
 *   POST /audioctor/ab/test    the dashboard (admin): {do:'create'|'start'|'stop'|'ship'|'delete', key, ...}
 *
 * Which version a copy gets is worked out, not stored: a hash of the test's key and the copy's random id (assign()).
 * The apps work it out by themselves, offline, and it is the same here, in Swift, C++ and Kotlin: the test vectors are in
 * contracts/specs/2026-12-31-ab-testing.md. The install id is the usage counts' (audioctor-usage.js): random, from no
 * hardware and no account. The app's switch for usage counts turns this off too.
 *
 *   schema-audioctor-ab.sql
 */
import * as SD from './audioctor.js';
import { ipTag } from '../shared/crypto.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const now = () => Math.floor(Date.now() / 1000);
const DAY = 86400;
const APPS = ['mac', 'mac-store', 'win', 'ios', 'android'];
/** The first steps, in the order they are drawn. A new one is added here and in the apps' list. */
export const EVENTS = ['first_open', 'tour_done', 'first_file', 'first_cure', 'first_slide', 'first_tool', 'export_asked', 'sign_in',
  'first_export', 'wall_hit', 'paywall_seen', 'buy_tapped', 'trial_started', 'plan_started', 'notify_allowed'];
const KEY_RE = /^[a-z][a-z0-9-]{1,31}$/, WORD_RE = /^[a-z][a-z0-9-]{0,23}$/, VERSION_RE = /^\d{1,3}(\.\d{1,4}){0,3}$/;
const SLACK = 60;                      // two sendings of one copy can disagree by the network's delay

// ── who gets what ──────────────────────────────────────────────────────────
/** FNV-1a over the text's bytes, then murmur3's last mix: 32 bits. ASCII only (keys and hex ids are). */
export function hash32(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
/** The version a copy gets, or null when it is outside the test's share. weights: [["a",50],["b",50]]. */
export function assign(key, install, weights, share = 100) {
  if (hash32(`${key}|in|${install}`) % 10000 >= share * 100) return null;
  const total = weights.reduce((n, w) => n + w[1], 0);
  let left = hash32(`${key}|${install}`) % total;
  for (const [v, w] of weights) { if (left < w) return v; left -= w; }
  return weights[0][0];
}
const older = (a, b) => {              // version a before version b
  const x = String(a || '0').split('.').map(Number), y = String(b || '0').split('.').map(Number);
  for (let i = 0; i < 4; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0);
  return false;
};
const parse = (t) => ({ ...t, variants: JSON.parse(t.variants), apps: JSON.parse(t.apps) });
const weightsOf = (t) => t.variants.map((v) => [v.key, v.weight]);

// ── what the numbers allow ─────────────────────────────────────────────────
/** The normal curve: the share below z, and back (Acklam's fit, good to 1e-9 relative). */
export function phi(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp(-z * z / 2);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}
export function zOf(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const tail = (q) => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  if (p < 0.02425) return tail(Math.sqrt(-2 * Math.log(p)));
  if (p > 1 - 0.02425) return -tail(Math.sqrt(-2 * Math.log(1 - p)));
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
/** Copies each version needs to find `lift` (relative) over `baseline`, 80 times in 100; two-sided. More than two versions:
 *  each is held against a, so the allowed error is shared between them. */
export function needed(baseline, lift, alpha = 0.05, versions = 2) {
  const p1 = baseline, p2 = baseline * (1 + lift), m = (p1 + p2) / 2;
  const za = zOf(1 - alpha / (versions - 1) / 2), zb = zOf(0.8);
  return Math.ceil(((za * Math.sqrt(2 * m * (1 - m)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) / (p2 - p1)) ** 2);
}
const wilson = (x, n, z) => {
  if (!n) return [0, 1];
  const p = x / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
};
/** b against a: the difference, its interval (Newcombe, from the two Wilson intervals) and the two-sided p (pooled z). */
export function compare(xa, na, xb, nb, alpha) {
  if (!na || !nb) return null;
  const z = zOf(1 - alpha / 2), pa = xa / na, pb = xb / nb, [la, ua] = wilson(xa, na, z), [lb, ub] = wilson(xb, nb, z);
  const m = (xa + xb) / (na + nb), se = Math.sqrt(m * (1 - m) * (1 / na + 1 / nb));
  return { diff: pb - pa, lo: pb - pa - Math.hypot(pb - lb, ua - pa), hi: pb - pa + Math.hypot(ub - pb, pa - la),
           p: se ? 2 * (1 - phi(Math.abs(pb - pa) / se)) : 1 };
}
/** Did the copies split as they should? p of a chi-square over 2 or 3 versions; under 0.001 something is broken. */
export function splitP(counts, weights) {
  const n = counts.reduce((a, b) => a + b, 0), w = weights.reduce((a, b) => a + b, 0);
  if (!n) return 1;
  const chi = counts.reduce((s, c, i) => { const e = n * weights[i] / w; return s + (c - e) ** 2 / e; }, 0);
  return counts.length === 2 ? 2 * (1 - phi(Math.sqrt(chi))) : Math.exp(-chi / 2);
}

// ── the apps ───────────────────────────────────────────────────────────────
export async function audioctorAb(req, env) {
  const raw = await req.text().catch(() => '');
  if (raw.length > 8192) return json({ error: 'too_big' }, 413);
  let b; try { b = JSON.parse(raw); } catch { return json({ error: 'bad_json' }, 400); }
  if (!b || b.v !== 1) return json({ error: 'bad_version' }, 400);
  const app = APPS.includes(b.app) ? b.app : null;
  const install = /^[0-9a-f]{32}$/.test(String(b.install)) ? b.install : null;
  const version = VERSION_RE.test(String(b.version)) ? String(b.version) : null;
  if (!app || !install || !version) return json({ error: 'bad_install' }, 400);

  const t = now();
  const at = (ago) => { const s = Math.floor(Number(ago)); return Number.isFinite(s) && s >= 0 && s <= 40 * DAY ? t - s : null; };
  const tests = ((await env.DB.prepare(`SELECT * FROM audioctor_ab_tests WHERE status != 'draft'`).all()).results || []).map(parse);

  const stmts = [], seen = new Set();
  for (const x of (Array.isArray(b.events) ? b.events : []).slice(0, 20)) {
    const when = x && at(x.ago);
    if (when == null || !EVENTS.includes(x.e) || seen.has(x.e)) continue;
    seen.add(x.e);
    const detail = x.d != null && WORD_RE.test(String(x.d)) ? String(x.d) : null;
    const country = x.e === 'first_open' && req.cf && /^[A-Z]{2}$/.test(String(req.cf.country || '')) ? req.cf.country : null;
    stmts.push(env.DB.prepare(
      `INSERT OR IGNORE INTO audioctor_ab_events (install, event, app, version, detail, country, at, received_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(install, x.e, app, version, detail, country, when, t));
  }
  for (const x of (Array.isArray(b.shown) ? b.shown : []).slice(0, 20)) {
    const when = x && at(x.ago), test = x && tests.find((q) => q.key === x.k);
    if (when == null || !test || !test.variants.some((v) => v.key === x.v) || !test.apps.includes(app)) continue;
    if (when < test.started_at - SLACK || when > (test.ended_at || t) + SLACK) continue;     // a test counts while it runs
    const off = assign(test.key, install, weightsOf(test), test.share) === x.v ? 0 : 1;
    stmts.push(env.DB.prepare(
      `INSERT OR IGNORE INTO audioctor_ab_shown (test, install, variant, app, version, off, at, received_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(test.key, install, x.v, app, version, off, when, t));
  }
  if (stmts.length) {
    // a copy can only ever write its own dozen rows, so the limit is on who makes copies up: one address, by its keyed tag
    const ip = req.headers.get('cf-connecting-ip') || 'x';
    const wait = await SD.throttle(env, 'ab:' + await ipTag(env, ip, 'adab'), 240, 3600);
    if (wait) return json({ error: 'slow_down', retryIn: wait }, 429);
    await env.DB.batch(stmts);
  }
  return json({ ok: true, tests: tests
    .filter((q) => q.status !== 'stopped' && q.apps.includes(app) && !(q.min_version && older(version, q.min_version)))
    .map((q) => ({ k: q.key, w: weightsOf(q), share: q.share, aud: q.audience, ago: t - q.started_at,
                   ...(q.status === 'shipped' ? { win: q.winner } : {}) })) });
}

// ── the dashboard ──────────────────────────────────────────────────────────
/** One test with its numbers: per version, the copies (n), those counted (ripe: their days are up), how many reached the goal; and a verdict. */
export async function abResult(env, test, t = now()) {
  const win = test.window_days * DAY, ripeAt = t - win;
  const all = async (sql, ...b) => ((await env.DB.prepare(sql).bind(...b).all()).results) || [];
  // A copy that had reached the goal before it saw the test says nothing about it: left out (g.at < s.at).
  // The answer is read once: only the first per_arm copies of each version count, in the order they saw it. More copies
  // after that do not move it, because an answer worked out again every day finds a winner that is not there far more often.
  const copies = `WITH s AS (SELECT s.install, s.variant, s.at, s.off, g.at AS goal, (g.at IS NOT NULL AND g.at < s.at - ${SLACK}) AS before
         FROM audioctor_ab_shown s LEFT JOIN audioctor_ab_events g ON g.install = s.install AND g.event = ?1 WHERE s.test = ?2),
       r AS (SELECT * FROM (SELECT install, variant, at, goal, ROW_NUMBER() OVER (PARTITION BY variant ORDER BY at, install) AS place
         FROM s WHERE NOT before AND at <= ?3) WHERE place <= ?4)`;
  const counts = await all(`${copies} SELECT variant AS v, COUNT(*) AS n, SUM(off) AS off, SUM(at >= ?5) AS lately, SUM(before) AS before FROM s GROUP BY variant`,
    test.goal, test.key, ripeAt, test.per_arm, t - 14 * DAY);
  const read = await all(`${copies} SELECT variant AS v, COUNT(*) AS ripe, SUM(goal IS NOT NULL AND goal <= at + ?5) AS hit FROM r GROUP BY variant`,
    test.goal, test.key, ripeAt, test.per_arm, win);
  const steps = await all(`${copies} SELECT r.variant AS v, e.event AS e, e.detail AS d, COUNT(*) AS n FROM r JOIN audioctor_ab_events e ON e.install = r.install
      WHERE e.at >= r.at - ${SLACK} AND e.at <= r.at + ?5 GROUP BY 1, 2, 3`, test.goal, test.key, ripeAt, test.per_arm, win);

  const alpha = test.alpha / (test.variants.length - 1), z = zOf(1 - test.alpha / 2);
  const arms = test.variants.map((v) => {
    const c = counts.find((x) => x.v === v.key) || {}, { ripe = 0, hit = 0 } = read.find((x) => x.v === v.key) || {}, after = {};
    for (const s of steps) if (s.v === v.key) {
      const e = after[s.e] || (after[s.e] = { n: 0, d: {} });
      e.n += s.n; if (s.d) e.d[s.d] = (e.d[s.d] || 0) + s.n;
    }
    const [lo, hi] = wilson(hit, ripe, z);
    return { key: v.key, name: v.name, weight: v.weight, n: c.n || 0, ripe, hit, before: c.before || 0, off: c.off || 0,
             lately: c.lately || 0, rate: ripe ? hit / ripe : null, lo, hi, after };
  });
  const [a, ...rest] = arms;
  for (const x of rest) x.vs = compare(a.hit, a.ripe, x.hit, x.ripe, alpha);

  const split = splitP(arms.map((x) => x.n), arms.map((x) => x.weight));
  const least = Math.min(...arms.map((x) => x.ripe)), off = arms.reduce((n, x) => n + x.off, 0);
  let verdict = 'draft';
  if (test.started_at) {
    if (split < 0.001 || off > arms.reduce((n, x) => n + x.n, 0) / 100) verdict = 'broken';
    else if (least < test.per_arm) verdict = 'waiting';
    else {
      const sure = rest.filter((x) => x.vs && x.vs.p < alpha).sort((x, y) => y.vs.diff - x.vs.diff);
      verdict = sure.length && sure[0].vs.diff > 0 ? 'win:' + sure[0].key : sure.length === rest.length ? 'win:a' : 'same';
    }
  }
  // how long is left, at the pace of the last two weeks
  const ran = test.started_at ? Math.max(1, Math.min(14, ((test.ended_at || t) - test.started_at) / DAY)) : 0;
  const pace = ran ? arms.reduce((n, x) => n + x.lately, 0) / ran : 0;
  const missing = arms.reduce((n, x) => n + Math.max(0, test.per_arm - x.n), 0);
  const daysLeft = verdict !== 'waiting' ? 0 : !missing ? test.window_days : pace ? Math.ceil(missing / pace + test.window_days) : null;
  return { ...test, arms, split, off, least, verdict, pace, daysLeft };
}

export async function audioctorAbAdmin(req, env, user) {
  if (!user || !user.admin) return json({ error: 'forbidden' }, 403);
  const q = new URL(req.url).searchParams, t = now();
  const span = Math.max(1, Math.min(365, Math.floor(Number(q.get('days'))) || 30)), app = APPS.includes(q.get('app')) ? q.get('app') : null;
  const all = async (sql, ...b) => ((await env.DB.prepare(sql).bind(...b).all()).results) || [];
  const from = t - span * DAY, only = app ? 'AND f.app = ?2' : '', bind = app ? [from, app] : [from];
  // the copies first opened in these days, and how far each came
  const steps = await all(
    `SELECT e.event AS e, e.detail AS d, COUNT(*) AS n FROM audioctor_ab_events f JOIN audioctor_ab_events e ON e.install = f.install
      WHERE f.event = 'first_open' AND f.detail = 'new' AND f.at >= ?1 ${only} GROUP BY 1, 2`, ...bind);
  const opens = await all(
    `SELECT date(f.at, 'unixepoch') AS day, f.app AS app, f.country AS country, COUNT(*) AS n FROM audioctor_ab_events f
      WHERE f.event = 'first_open' AND f.detail = 'new' AND f.at >= ?1 ${only} GROUP BY 1, 2, 3 ORDER BY 1`, ...bind);
  const funnel = EVENTS.map((e) => {
    const rows = steps.filter((s) => s.e === e), d = {};
    for (const r of rows) if (r.d && e !== 'first_open') d[r.d] = r.n;
    return { event: e, n: rows.reduce((n, r) => n + r.n, 0), detail: d };
  });
  const tests = [];
  for (const x of (await all(`SELECT * FROM audioctor_ab_tests ORDER BY CASE status WHEN 'running' THEN 0 WHEN 'draft' THEN 1 ELSE 2 END, created_at LIMIT 50`)).map(parse)) tests.push(await abResult(env, x, t));
  return json({ days: span, app, funnel, opens, perDay: funnel[0].n / span, tests, events: EVENTS });
}

/** Make a test, start it, stop it (everybody back to a), or give one version to everybody. */
export async function audioctorAbTest(req, env, user) {
  if (!user || !user.admin) return json({ error: 'forbidden' }, 403);
  const b = await req.json().catch(() => ({})), t = now();
  const key = KEY_RE.test(String(b.key)) ? b.key : null;
  if (!key) return json({ error: 'bad_key' }, 400);
  const text = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
  const row = await env.DB.prepare('SELECT * FROM audioctor_ab_tests WHERE key = ?').bind(key).first();
  const log = () => env.DB.prepare('INSERT INTO admin_log (actor_id, action, subject, detail, ts) VALUES (?, ?, ?, ?, ?)')
    .bind(user.id, 'audioctor_ab_' + b.do, key, JSON.stringify({ winner: b.winner || null }), t).run().catch(() => null);

  if (b.do === 'create') {
    if (row) return json({ error: 'key_taken' }, 409);          // a key is used once: its copies have been counted under it
    const names = (Array.isArray(b.variants) ? b.variants : []).map((n) => text(n, 60)).filter(Boolean);
    const apps = (Array.isArray(b.apps) ? b.apps : []).filter((a) => APPS.includes(a));
    const baseline = Number(b.baseline), lift = Number(b.lift), share = Math.floor(Number(b.share ?? 100)), days = Math.floor(Number(b.window_days ?? 7));
    const alpha = Number(b.alpha) === 0.2 ? 0.2 : 0.05, version = b.min_version ? String(b.min_version) : null;
    if (names.length < 2 || names.length > 3) return json({ error: 'two_or_three_versions' }, 400);
    if (!apps.length) return json({ error: 'no_app' }, 400);
    if (!EVENTS.includes(b.goal) || b.goal === 'first_open') return json({ error: 'bad_goal' }, 400);
    if (!(baseline > 0 && baseline < 1) || !(lift > 0) || baseline * (1 + lift) >= 1) return json({ error: 'bad_rates' }, 400);
    if (!(share >= 1 && share <= 100) || !(days >= 1 && days <= 30) || (version && !VERSION_RE.test(version))) return json({ error: 'bad_settings' }, 400);
    const variants = names.map((name, i) => ({ key: 'abc'[i], name, weight: 1 }));
    await env.DB.prepare(
      `INSERT INTO audioctor_ab_tests (key, name, why, variants, apps, min_version, audience, share, goal, window_days, baseline, lift, alpha, per_arm, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(key, text(b.name, 80) || key, text(b.why, 400), JSON.stringify(variants), JSON.stringify(apps), version, b.audience === 'all' ? 'all' : 'new',
           share, b.goal, days, baseline, lift, alpha, needed(baseline, lift, alpha, names.length), t).run();
    await log();
    return json({ ok: true, per_arm: needed(baseline, lift, alpha, names.length) });
  }
  if (!row) return json({ error: 'not_found' }, 404);
  const set = async (sql, ...v) => { await env.DB.prepare(`UPDATE audioctor_ab_tests SET ${sql} WHERE key = ?`).bind(...v, key).run(); await log(); return json({ ok: true }); };
  if (b.do === 'start' && row.status === 'draft') return set(`status = 'running', started_at = ?`, t);
  if (b.do === 'stop' && (row.status === 'running' || row.status === 'shipped')) return set(`status = 'stopped', winner = NULL, ended_at = COALESCE(ended_at, ?)`, t);
  if (b.do === 'ship' && row.status !== 'draft' && JSON.parse(row.variants).some((v) => v.key === b.winner))
    return set(`status = 'shipped', winner = ?, ended_at = COALESCE(ended_at, ?)`, b.winner, t);
  if (b.do === 'delete' && row.status === 'draft') { await env.DB.prepare('DELETE FROM audioctor_ab_tests WHERE key = ?').bind(key).run(); await log(); return json({ ok: true }); }
  return json({ error: 'not_now', status: row.status }, 409);
}
