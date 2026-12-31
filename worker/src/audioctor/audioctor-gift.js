/* Audioctor: a gift link (2026-12-14).
 *
 * Ori, 2026-12-14: a creator (Shayna) is to get a free plan, and he cannot keep asking people for their email to give
 * one (the email Give, audioctor-usage.js). "A coupon, or a one-time sign-in through an account that gets them the plan
 * for free"; they still make an account, with email, Google or Facebook.
 *
 * So: Ori makes a code in the dashboard (Audioctor › App › Give) with a length, a number of uses and a note, and sends
 * its link. The person opens it on the site (apps/audioctor-gift.html?g=CODE), makes an account or signs in, presses
 * Take it, and the plan lands on that account as the same record the email Give makes: an entitlement, product
 * audioctor, source 'comp', plan 'year', ending `months` from that day. Every app's Sign in (audioctor-connect.js) and
 * the Mac's licence pick it up with no change, and the dashboard's Given list shows it with its End now.
 *
 * App Review 3.1.1: a code is never entered inside the iPhone app, nor on the connect page it opens (?from=ios). This
 * page is the site's only, and nothing the app opens links to it.
 *
 *   POST /audioctor/gift/code       the dashboard (admin): {months, uses, note, days?} → {ok, code, url}
 *   POST /audioctor/gift/code/end   the dashboard (admin): {id} the link stops; plans already taken keep running
 *   GET  /audioctor/gift/codes      the dashboard (admin): the codes, newest first, with who took each
 *   POST /audioctor/gift/look       the page: {g} → {state, months, signedIn, email, taken, until, has}
 *   POST /audioctor/gift/take       the page, signed in: {g} → {ok, until} | {error, reason}
 *
 *   schema-audioctor-gift-codes.sql
 */
import { currentUser } from '../shared/session.js';
import { notifyOwner } from '../shared/analytics.js';
import * as SD from './audioctor.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const now = () => Math.floor(Date.now() / 1000);
const body = async (req) => { try { return await req.json(); } catch { return {}; } };
const int = (v, max) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0; };
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';       // no 0/O, 1/I: it may be read off a screen and typed
const CODE_RE = /^[A-Z2-9]{5}-[A-Z2-9]{5}$/;
export const GIFT_PAGE = `${SD.SITE}/apps/audioctor-gift.html`;

const makeCode = () => {
  const b = crypto.getRandomValues(new Uint8Array(10));
  const s = [...b].map((x) => ALPHA[x % ALPHA.length]).join('');
  return `${s.slice(0, 5)}-${s.slice(5)}`;
};
/** What a person typed or the link carried, as stored: upper case, the dash where it belongs. */
export const normGift = (v) => {
  const s = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  return s.length === 10 ? `${s.slice(0, 5)}-${s.slice(5)}` : '';
};
const endOf = (months, from = new Date()) => { const d = new Date(from); d.setUTCMonth(d.getUTCMonth() + months); return Math.floor(d.getTime() / 1000); };
const stateOf = (c) => !c ? 'none' : !c.active ? 'ended' : c.expires_at && c.expires_at <= now() ? 'expired'
  : c.used >= c.max_uses ? 'used_up' : 'open';
const SAY = {
  none: 'There is no gift with that code. Check the link you were sent.',
  ended: 'This gift link was switched off.',
  expired: 'This gift link has expired.',
  used_up: 'This gift has been taken already.',
};
const adminLog = (env, user, action, subject, detail) => env.DB.prepare(
  'INSERT INTO admin_log (actor_id, action, subject, detail, ts) VALUES (?, ?, ?, ?, ?)'
).bind(user.id, action, subject, JSON.stringify(detail), now()).run().catch(() => null);

// ── the dashboard ───────────────────────────────────────────────────────────

/** POST /audioctor/gift/code — a new code: `months` (1–36) each, `uses` accounts (1–1000), a note, and optionally the
 *  number of `days` the link stays open. */
export async function giftCodeCreate(req, env, user) {
  if (!user || !user.admin) return json({ error: 'forbidden' }, 403);
  const b = await body(req);
  const months = int(b.months, 12);      // a key takes at most 400 days (audioctor-keys.js): a longer plan unlocked nothing (found 2026-12-31)
  if (!months) return json({ error: 'bad_months' }, 400);
  const uses = int(b.uses, 1000);
  if (!uses) return json({ error: 'bad_uses' }, 400);
  const days = int(b.days, 3650);
  const note = String(b.note || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 80) || null;
  const t = now();
  for (let i = 0; i < 4; i++) {
    const code = makeCode();
    const r = await env.DB.prepare(
      `INSERT OR IGNORE INTO audioctor_gift_codes (code, months, max_uses, used, note, expires_at, active, created_by, created_at)
       VALUES (?, ?, ?, 0, ?, ?, 1, ?, ?)`
    ).bind(code, months, uses, note, days ? t + days * 86400 : null, user.id, t).run();
    if (r.meta && r.meta.changes) {
      await adminLog(env, user, 'audioctor_gift_code', code, { months, uses, days: days || null, note });
      return json({ ok: true, id: r.meta.last_row_id, code, months, uses, note, url: `${GIFT_PAGE}?g=${code}` });
    }
  }
  return json({ error: 'try_again' }, 500);
}

/** POST /audioctor/gift/code/end — the link stops working. A plan already taken with it keeps running (End now on it,
 *  in the Given list, ends that one). */
export async function giftCodeEnd(req, env, user) {
  if (!user || !user.admin) return json({ error: 'forbidden' }, 403);
  const id = int((await body(req)).id, 1e12);
  const r = await env.DB.prepare('UPDATE audioctor_gift_codes SET active = 0, ended_at = ? WHERE id = ? AND active = 1')
    .bind(now(), id).run();
  if (!r.meta || !r.meta.changes) return json({ error: 'not_found' }, 404);
  await adminLog(env, user, 'audioctor_gift_code_end', String(id), {});
  return json({ ok: true });
}

/** GET /audioctor/gift/codes — every code, newest first, and the accounts that took it. */
export async function giftCodes(env, user) {
  if (!user || !user.admin) return json({ error: 'forbidden' }, 403);
  const all = async (sql) => ((await env.DB.prepare(sql).all().catch(() => ({ results: [] }))).results) || [];
  const codes = await all('SELECT * FROM audioctor_gift_codes ORDER BY created_at DESC, id DESC LIMIT 200');
  const taken = await all(`SELECT r.code_id, r.email, r.created_at, e.expires_at, e.status
                             FROM audioctor_gift_redemptions r LEFT JOIN entitlements e ON e.id = r.entitlement_id
                            ORDER BY r.created_at`);
  const by = new Map();
  for (const t of taken) (by.get(t.code_id) || by.set(t.code_id, []).get(t.code_id)).push(t);
  return json({ codes: codes.map((c) => ({ id: c.id, code: c.code, months: c.months, uses: c.max_uses, used: c.used,
    note: c.note, created_at: c.created_at, expires_at: c.expires_at, state: stateOf(c), url: `${GIFT_PAGE}?g=${c.code}`,
    taken: (by.get(c.id) || []).map((t) => ({ email: t.email, at: t.created_at, until: t.expires_at, status: t.status })) })) });
}

// ── the page ────────────────────────────────────────────────────────────────

async function findCode(env, raw) {
  const code = normGift(raw);
  return code ? env.DB.prepare('SELECT * FROM audioctor_gift_codes WHERE code = ?').bind(code).first() : null;
}
async function takenBy(env, c, user) {
  return c && user ? env.DB.prepare(
    `SELECT r.created_at, e.expires_at FROM audioctor_gift_redemptions r LEFT JOIN entitlements e ON e.id = r.entitlement_id
      WHERE r.code_id = ? AND r.user_id = ?`).bind(c.id, user.id).first() : null;
}

/** POST /audioctor/gift/look — what the link gives, and where the signed-in account stands with it. */
export async function giftLook(req, env) {
  const ip = req.headers.get('cf-connecting-ip') || 'x';
  const wait = await SD.throttle(env, `adgiftlook:${ip}`, 60, 3600);
  if (wait) return json({ error: 'slow_down', retryIn: wait }, 429);
  const c = await findCode(env, (await body(req)).g);
  const user = await currentUser(req, env).catch(() => null);
  const mine = await takenBy(env, c, user);
  const ent = user ? await SD.activeEntitlement(env, user) : null;
  const state = stateOf(c);
  return json({
    state: mine ? 'taken' : state, reason: mine ? null : SAY[state] || null,
    months: c ? c.months : null,
    signedIn: !!user, email: user ? user.email : null,
    until: mine ? mine.expires_at : null,
    has: ent ? { until: ent.expires_at || null } : null,          // a plan the account has already
  });
}

/** POST /audioctor/gift/take — the signed-in account takes the gift. */
export async function giftTake(req, env) {
  const user = await currentUser(req, env).catch(() => null);
  if (!user || !user.id || !user.email) return json({ error: 'sign_in_required' }, 401);
  const ip = req.headers.get('cf-connecting-ip') || 'x';
  const wait = (await SD.throttle(env, `adgifttake:${user.id}`, 10, 3600)) || (await SD.throttle(env, `adgifttake-ip:${ip}`, 30, 3600));
  if (wait) return json({ error: 'slow_down', retryIn: wait, reason: 'Too many tries. Wait a little and press it again.' }, 429);
  const c = await findCode(env, (await body(req)).g);
  const had = await takenBy(env, c, user);
  if (had) return json({ ok: true, already: true, until: had.expires_at, email: user.email });
  const state = stateOf(c);
  if (state !== 'open') return json({ error: state, reason: SAY[state] }, state === 'none' ? 404 : 410);

  // An account that has Audioctor for good, or for longer than this gift, keeps what it has: the gift is not used up.
  const until = endOf(c.months);
  const ent = await SD.activeEntitlement(env, user);
  if (ent && (!ent.expires_at || ent.expires_at >= until))
    return json({ error: 'has_plan', until: ent.expires_at || null,
      reason: ent.expires_at ? `This account has Audioctor until ${new Date(ent.expires_at * 1000).toISOString().slice(0, 10)} already, longer than this gift. Keep the link for someone else.`
                             : 'This account owns Audioctor already. Keep the link for someone else.' }, 409);

  // One use, claimed in one statement (two people pressing at once cannot both take the last), then this account's row
  // (an account takes a code once: a second press finds it and answers as the first).
  const email = String(user.email).trim().toLowerCase(), t = now();
  const row = await env.DB.prepare(
    'INSERT OR IGNORE INTO audioctor_gift_redemptions (code_id, user_id, email, created_at) VALUES (?, ?, ?, ?)'
  ).bind(c.id, user.id, email, t).run();
  if (!row.meta || !row.meta.changes) {
    const again = await takenBy(env, c, user);
    return json({ ok: true, already: true, until: again ? again.expires_at : null, email });
  }
  const claim = await env.DB.prepare(
    `UPDATE audioctor_gift_codes SET used = used + 1
      WHERE id = ? AND active = 1 AND used < max_uses AND (expires_at IS NULL OR expires_at > ?)`
  ).bind(c.id, t).run();
  if (!claim.meta || !claim.meta.changes) {
    await env.DB.prepare('DELETE FROM audioctor_gift_redemptions WHERE code_id = ? AND user_id = ?').bind(c.id, user.id).run();
    const s = stateOf(await findCode(env, c.code));
    return json({ error: s, reason: SAY[s] || SAY.used_up }, 410);
  }
  const granted = await SD.grantEntitlement(env, { email, ext_ref: `giftcode-${c.id}-${user.id}`, amount: 0, currency: 'USD',
                                                   plan: 'year', source: 'comp', expiresAt: until });
  await env.DB.prepare('UPDATE audioctor_gift_redemptions SET entitlement_id = ? WHERE code_id = ? AND user_id = ?')
    .bind(granted.id, c.id, user.id).run();
  await notifyOwner(env, 'audioctor_gift', `Audioctor gift taken${c.note ? ': ' + c.note : ''}`,
    `${email} took the gift link ${c.code}${c.note ? ' (' + c.note + ')' : ''}: ${c.months} months, until ${new Date(until * 1000).toISOString().slice(0, 10)}.\n`
    + `Used ${c.used + 1} of ${c.max_uses}.\n\n${SD.SITE}/dashboard.html (Audioctor › App › Give)`).catch(() => {});
  return json({ ok: true, until, email, months: c.months });
}
