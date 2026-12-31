/* Audioctor: how the apps are used, and a plan given by hand (2026-12-05).
 *
 * Ori, 2026-12-05: people downloaded the app from the App Store and he cannot see them; "find a way to see who
 * downloaded, who uses it, when, how many files were opened and exported, which tools were used". And: a gift code
 * sent his daughter to the App Store's checkout, with nowhere to type it; "a simpler way to give a plan".
 *
 *   POST /audioctor/usage        every app, once a day (no cookie: CSRF-exempt, rate-limited)
 *        {v:1, app, install, version, os, arch, plan, lang, m?, days:[{day, sessions, minutes, opened, openedSec,
 *         exported, exportedSec, tools:{name: files}}]}
 *        A day the app sends again replaces what it sent before (its counts only grow within a day).
 *        Nothing about a file's content: the apps count, they never send names, sound or text.
 *        A phone seen for the first time mails the owner (2026-12-31, Ori: "an alert every time somebody downloads
 *        the app to a phone"). Apple and Google tell nobody of one download, so this is the nearest true thing: a
 *        copy's first ping, a minute after it first opens. A copy that never opens, or has the switch off, is not seen.
 *   GET  /audioctor/usage/admin  the dashboard (admin): per day, per app, the tools, the copies
 *   POST /audioctor/gift         the dashboard (admin): {email, months, note} a plan for that email, at once, free
 *   POST /audioctor/gift/end     the dashboard (admin): {id} ends a given plan now
 *   GET  /audioctor/gift         the dashboard (admin): the plans given, newest first
 *
 * A given plan is an entitlement (product audioctor, source 'comp', plan 'year', expires_at): the person signs in with
 * that email from the app (the Mac's Sign in: audioctor-connect.js), and the key comes by itself, ending when the plan
 * does. No email is sent: Ori tells them. The spec every app follows: audioctor/ledger/features/usage-data.md.
 *
 *   schema-audioctor-usage.sql
 */
import * as SD from './audioctor.js';
import { sendMail } from '../shared/mail.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const now = () => Math.floor(Date.now() / 1000);
const APPS = ['mac', 'mac-store', 'win', 'ios', 'android'];
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TOOL_RE = /^[a-z][a-z0-9-]{0,31}$/;
const int = (v, max = 1e7) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0; };
const pick = (v, re, len = 32) => { const s = String(v == null ? '' : v).slice(0, len); return re.test(s) ? s : null; };
const dayStr = (sec) => new Date(sec * 1000).toISOString().slice(0, 10);
const owner = (env) => env.ALERT_TO || 'oritoledano@gmail.com';
const PHONES = { ios: 'iPhone', android: 'Android' };

/* The mail for a phone's first ping. It says only what the ping said: no address, no name, nothing of a file. */
export function newPhoneMail(row, total) {
  const kind = PHONES[row.app];
  const where = row.country || 'country unknown';
  return {
    subject: `[Audioctor] New ${kind}: ${where}`,
    text: [
      `A new ${kind} opened Audioctor for the first time.`,
      '',
      `Country: ${where}`,
      `Version: ${row.version || '?'}`,
      `System: ${row.os || '?'}`,
      `Language: ${row.lang || '?'}`,
      `Plan: ${row.plan || '?'}`,
      '',
      `${kind}s seen so far: ${total}`,
      '',
      'Counted when the app first opens, not at the download. A phone whose owner never opened the app, or',
      'turned usage off, is not here; a test build of ours is. The full count is in the store\'s own reports.',
      'Dashboard: https://snowstar.company/dashboard.html (Audioctor > App > Usage)',
    ].join('\n'),
  };
}

/** POST /audioctor/usage — an app's counts, for each day it has not sent yet (and today, so far). */
export async function audioctorUsage(req, env, ctx) {
  const raw = await req.text().catch(() => '');
  if (raw.length > 32768) return json({ error: 'too_big' }, 413);
  let b; try { b = JSON.parse(raw); } catch { return json({ error: 'bad_json' }, 400); }
  if (!b || b.v !== 1) return json({ error: 'bad_version' }, 400);
  const app = APPS.includes(b.app) ? b.app : null;
  const install = pick(b.install, /^[0-9a-f]{32}$/);
  if (!app || !install) return json({ error: 'bad_install' }, 400);
  const ip = req.headers.get('cf-connecting-ip') || 'x';
  const wait = (await SD.throttle(env, `adusage:${install}`, 24, 3600)) || (await SD.throttle(env, `adusage-ip:${ip}`, 240, 3600));
  if (wait) return json({ error: 'slow_down', retryIn: wait }, 429);

  const version = pick(b.version, /^\d{1,3}(\.\d{1,4}){1,3}$/, 20);
  const os = pick(b.os, /^[\w .()-]{1,24}$/, 24);
  const arch = pick(b.arch, /^[\w-]{1,16}$/, 16);
  const plan = pick(b.plan, /^[a-z-]{1,16}$/, 16);
  const lang = pick(b.lang, /^[a-z]{2}(-[A-Za-z]{2,4})?$/, 10);
  // the machine hash, only from the site's Mac (the store builds promise not to link): as the update check sends it
  const m = app === 'mac' ? pick(b.m, /^[0-9a-f]{16}$/, 16) : null;
  const country = req.cf && /^[A-Z]{2}$/.test(String(req.cf.country || '')) ? req.cf.country : null;

  // days within 40 days back and one ahead (the app's clock and time zone), at most 40 of them
  const t = now(), lo = dayStr(t - 40 * 86400), hi = dayStr(t + 86400);
  const seen = new Set();
  const days = (Array.isArray(b.days) ? b.days : []).slice(0, 40).map((d) => {
    const day = d && DAY_RE.test(String(d.day)) ? String(d.day) : null;
    if (!day || day < lo || day > hi || seen.has(day)) return null;
    seen.add(day);
    const tools = {};
    if (d.tools && typeof d.tools === 'object')
      for (const [k, n] of Object.entries(d.tools).slice(0, 64)) if (TOOL_RE.test(k) && int(n, 1e5)) tools[k] = int(n, 1e5);
    return { day, sessions: int(d.sessions, 1e4), minutes: int(d.minutes, 1440), opened: int(d.opened, 1e5),
             openedSec: int(d.openedSec, 1e8), exported: int(d.exported, 1e5), exportedSec: int(d.exportedSec, 1e8), tools };
  }).filter(Boolean);

  // a phone's first ping is told to the owner; whether it is the first is asked before the row is written
  const fresh = PHONES[app]
    ? !(await env.DB.prepare('SELECT 1 FROM audioctor_usage_installs WHERE install = ?').bind(install).first().catch(() => 1))
    : false;
  const first = days.length ? days.map((d) => d.day).sort()[0] : null;
  const stmts = [env.DB.prepare(
    `INSERT INTO audioctor_usage_installs (install, app, first_seen, last_seen, first_day, version, os, arch, plan, lang, country, machine_hash, pings)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
     ON CONFLICT (install) DO UPDATE SET last_seen = excluded.last_seen,
       first_day = CASE WHEN audioctor_usage_installs.first_day IS NULL OR excluded.first_day < audioctor_usage_installs.first_day
                        THEN excluded.first_day ELSE audioctor_usage_installs.first_day END,
       version = COALESCE(excluded.version, audioctor_usage_installs.version), os = COALESCE(excluded.os, audioctor_usage_installs.os),
       arch = COALESCE(excluded.arch, audioctor_usage_installs.arch), plan = COALESCE(excluded.plan, audioctor_usage_installs.plan),
       lang = COALESCE(excluded.lang, audioctor_usage_installs.lang), country = COALESCE(excluded.country, audioctor_usage_installs.country),
       machine_hash = COALESCE(excluded.machine_hash, audioctor_usage_installs.machine_hash), pings = audioctor_usage_installs.pings + 1`
  ).bind(install, app, t, t, first, version, os, arch, plan, lang, country, m)];
  for (const d of days) stmts.push(env.DB.prepare(
    `INSERT INTO audioctor_usage_days (install, day, app, version, plan, sessions, minutes, opened, opened_sec, exported, exported_sec, tools, received_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (install, day) DO UPDATE SET version = excluded.version, plan = excluded.plan, sessions = excluded.sessions,
       minutes = excluded.minutes, opened = excluded.opened, opened_sec = excluded.opened_sec, exported = excluded.exported,
       exported_sec = excluded.exported_sec, tools = excluded.tools, received_at = excluded.received_at`
  ).bind(install, d.day, app, version, plan, d.sessions, d.minutes, d.opened, d.openedSec, d.exported, d.exportedSec,
         JSON.stringify(d.tools), t));
  await env.DB.batch(stmts);
  if (fresh) {
    // after the reply, and never the app's problem: a mail that fails loses the mail, not the counts
    const tell = (async () => {
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM audioctor_usage_installs WHERE app = ?').bind(app).first().catch(() => null);
      await sendMail(env, { to: owner(env), ...newPhoneMail({ app, version, os, lang, plan, country }, (n && n.n) || 1) });
    })().catch(() => {});
    if (ctx && ctx.waitUntil) ctx.waitUntil(tell); else await tell;
  }
  return json({ ok: true, days: days.length });
}

/** GET /audioctor/usage/admin?days=30 — what the dashboard draws. */
export async function audioctorUsageAdmin(req, env, user) {
  if (!user || !user.admin) return json({ error: 'forbidden' }, 403);
  const span = Math.max(1, Math.min(365, int(new URL(req.url).searchParams.get('days')) || 30));
  const t = now(), from = dayStr(t - (span - 1) * 86400);
  const all = async (sql, ...binds) => ((await env.DB.prepare(sql).bind(...binds).all().catch(() => ({ results: [] }))).results) || [];

  const rows = await all('SELECT * FROM audioctor_usage_days WHERE day >= ? ORDER BY day LIMIT 50000', from);
  const installs = await all('SELECT * FROM audioctor_usage_installs ORDER BY last_seen DESC LIMIT 1000');

  // per day: copies that opened the app, new copies, files in and out, minutes; and each app's share
  const byDay = new Map();
  for (let s = t - (span - 1) * 86400; s <= t; s += 86400) byDay.set(dayStr(s), { day: dayStr(s), active: 0, fresh: 0, opened: 0, exported: 0, minutes: 0, apps: {} });
  for (const i of installs) { const d = byDay.get(i.first_day || dayStr(i.first_seen)); if (d) d.fresh++; }
  const tools = {}, per = new Map();
  for (const r of rows) {
    const d = byDay.get(r.day);
    if (d) {
      d.active++; d.opened += r.opened; d.exported += r.exported; d.minutes += r.minutes;
      d.apps[r.app] = (d.apps[r.app] || 0) + 1;
    }
    let used = {}; try { used = JSON.parse(r.tools || '{}') || {}; } catch {}
    for (const [k, n] of Object.entries(used)) {
      const x = tools[k] || (tools[k] = { tool: k, files: 0, copies: new Set(), apps: {} });
      x.files += n; x.copies.add(r.install); x.apps[r.app] = (x.apps[r.app] || 0) + n;
    }
    const p = per.get(r.install) || { days: 0, opened: 0, exported: 0, minutes: 0 };
    p.days++; p.opened += r.opened; p.exported += r.exported; p.minutes += r.minutes;
    per.set(r.install, p);
  }

  // a Mac from the site is known by its account where it has a key or signed in (as audioctor.js installsFor)
  const hash = async (id) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(id))))]
    .map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 16);
  const known = new Map();
  if (installs.some((i) => i.machine_hash)) {
    const acts = await all('SELECT machine_id, email, owner_name FROM audioctor_activations');
    const cons = await all('SELECT machine_id, email FROM audioctor_connect WHERE user_id IS NOT NULL');
    for (const r of [...cons, ...acts]) known.set(await hash(r.machine_id), r.owner_name || r.email);
  }

  const since = (d) => t - d * 86400;
  const totals = { copies: installs.length, active1: 0, active7: 0, active30: 0, apps: {} };
  for (const i of installs) {
    const a = totals.apps[i.app] || (totals.apps[i.app] = { copies: 0, active7: 0 });
    a.copies++;
    if (i.last_seen > since(1)) totals.active1++;
    if (i.last_seen > since(7)) { totals.active7++; a.active7++; }
    if (i.last_seen > since(30)) totals.active30++;
  }
  return json({
    days: span, totals,
    perDay: [...byDay.values()],
    tools: Object.values(tools).map((x) => ({ tool: x.tool, files: x.files, copies: x.copies.size, apps: x.apps }))
      .sort((a, b) => b.files - a.files),
    installs: installs.slice(0, 500).map((i) => ({
      install: i.install.slice(0, 8), app: i.app, version: i.version, os: i.os, arch: i.arch, plan: i.plan, lang: i.lang,
      country: i.country, first_seen: i.first_seen, last_seen: i.last_seen, account: i.machine_hash ? known.get(i.machine_hash) || null : null,
      ...(per.get(i.install) || { days: 0, opened: 0, exported: 0, minutes: 0 }),
    })),
  });
}

/** POST /audioctor/gift — a plan for an email, now, free, for `months` (1 to 36). */
export async function audioctorGift(req, env, user) {
  if (!user || !user.admin) return json({ error: 'forbidden' }, 403);
  const b = await req.json().catch(() => ({}));
  const email = String(b.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) return json({ error: 'bad_email' }, 400);
  const months = int(b.months, 12);      // a key takes at most 400 days (audioctor-keys.js): a longer plan unlocked nothing (found 2026-12-31)
  if (!months) return json({ error: 'bad_months' }, 400);
  const end = new Date(); end.setUTCMonth(end.getUTCMonth() + months);
  const expiresAt = Math.floor(end.getTime() / 1000);
  const note = String(b.note || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 80);
  const ref = 'gift-' + crypto.randomUUID().slice(0, 8);
  const ent = await SD.grantEntitlement(env, { email, ext_ref: ref, amount: 0, currency: 'USD', plan: 'year', source: 'comp', expiresAt });
  await env.DB.prepare('INSERT INTO admin_log (actor_id, action, subject, detail, ts) VALUES (?, ?, ?, ?, ?)')
    .bind(user.id, 'audioctor_gift', email, JSON.stringify({ ref, months, note, entitlement: ent.id }), now()).run().catch(() => null);
  return json({ ok: true, id: ent.id, email, ref, expires_at: expiresAt, months });
}

/** POST /audioctor/gift/end — a given plan ends now. A key already on a device keeps its own end date. */
export async function audioctorGiftEnd(req, env, user) {
  if (!user || !user.admin) return json({ error: 'forbidden' }, 403);
  const b = await req.json().catch(() => ({}));
  const id = int(b.id, 1e12);
  const r = await env.DB.prepare(
    `UPDATE entitlements SET status = 'revoked', revoked_at = ? WHERE id = ? AND product = 'audioctor' AND source = 'comp' AND status = 'active'`
  ).bind(now(), id).run();
  if (!r.meta || !r.meta.changes) return json({ error: 'not_found' }, 404);
  await env.DB.prepare('INSERT INTO admin_log (actor_id, action, subject, detail, ts) VALUES (?, ?, ?, ?, ?)')
    .bind(user.id, 'audioctor_gift_end', String(id), '{}', now()).run().catch(() => null);
  return json({ ok: true });
}

/** GET /audioctor/gift — the given plans, newest first, for the dashboard's Give tab. */
export async function audioctorGifts(env, user) {
  if (!user || !user.admin) return json({ error: 'forbidden' }, 403);
  return json({ gifts: ((await env.DB.prepare(
    `SELECT e.id, e.email, e.status, e.created_at, e.expires_at, e.revoked_at, e.ext_ref,
            (SELECT COUNT(*) FROM audioctor_activations a WHERE a.entitlement_id = e.id AND a.status = 'issued') AS devices,
            (SELECT GROUP_CONCAT(COALESCE(a.platform, '?')) FROM audioctor_activations a
              WHERE a.entitlement_id = e.id AND a.status IN ('issued','renewing')) AS platforms
       FROM entitlements e WHERE e.product = 'audioctor' AND e.source = 'comp' ORDER BY e.created_at DESC LIMIT 200`
  ).all().catch(() => ({ results: [] }))).results) || [] });
}
