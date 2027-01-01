/**
 * Owner-only member management from the dashboard: edit a member's name and
 * newsletter flag, or delete the account outright.
 *
 * Deletion is deliberately conservative about rights, and complete about the
 * person (2026-10-14): it is reset.js erasePerson, the same erasure the privacy
 * policy promises — everything about them goes, their orders stay stripped for
 * tax. But a
 * member with a submission, a signed rights declaration, or a collaborator
 * credit has a footprint that matters after they're deleted (an artist's
 * upload history, a legal signature, someone else's royalty split) — so
 * deletion is refused rather than silently destroying that record. Editing
 * (rename, opt them out of the newsletter) always works regardless.
 */

import { erasePerson } from './reset.js';
import * as C from './creem.js';
import { sendMail } from './mail.js';

const now = () => Math.floor(Date.now() / 1000);
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export async function updateMember(req, env, user) {
  if (!user || !user.admin) return json({ error: 'forbidden' }, 403);
  const b = await req.json().catch(() => ({}));
  const id = String(b.id || '');
  if (!id) return json({ error: 'id_required' }, 400);
  const target = await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(id).first();
  if (!target) return json({ error: 'not_found' }, 404);

  const sets = [], vals = [];
  if (b.name !== undefined) { sets.push('name = ?'); vals.push(String(b.name || '').trim().slice(0, 80) || null); }
  if (b.newsletter !== undefined) { sets.push('newsletter = ?'); vals.push(b.newsletter ? 1 : 0); }
  if (!sets.length) return json({ error: 'nothing_to_update' }, 400);
  vals.push(id);
  await env.DB.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).bind(...vals).run();
  return json({ ok: true });
}

export async function deleteMember(req, env, user) {
  if (!user || !user.admin) return json({ error: 'forbidden' }, 403);
  const b = await req.json().catch(() => ({}));
  const id = String(b.id || '');
  if (!id) return json({ error: 'id_required' }, 400);
  if (id === user.id) return json({ error: 'cannot_delete_self' }, 400);

  const target = await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(id).first();
  if (!target) return json({ error: 'not_found' }, 404);

  const footprint = await env.DB.prepare(
    `SELECT
       (SELECT COUNT(*) FROM submissions WHERE user_id = ?) AS subs,
       (SELECT COUNT(*) FROM rights_decls WHERE signer_user_id = ?) AS decls,
       (SELECT COUNT(*) FROM collaborators WHERE user_id = ?) AS credits`
  ).bind(id, id, id).first();
  if (footprint.subs || footprint.decls || footprint.credits) {
    return json({ error: 'has_rights_history', footprint }, 409);
  }

  // Sessions, favorites, identities, downloads, resets, and since 2026-10-14 everything else
  // about them (erasePerson); the ghost profile survives, unclaimed again.
  const r = await erasePerson(env, { uid: id });
  try {
    await env.DB.prepare('INSERT INTO admin_log (actor_id, action, subject, detail, ts) VALUES (?, ?, ?, ?, ?)')
      .bind(user.email || 'owner', 'member_delete', 'erased:' + id, r.done.join(', ').slice(0, 400), now()).run();
  } catch { /* the deletion happened either way */ }
  return json({ ok: true, done: r.done });
}

/**
 * One member, everything about them, for the dashboard's detail drawer.
 *
 * Deliberately assembled from several small queries rather than one joined
 * monster: a member with 40 downloads and 60 favorites would multiply into
 * 2,400 rows under a naive join, and the counts would all be wrong. Each
 * relationship is read on its own and capped, so the drawer stays cheap
 * however heavy the account gets.
 *
 * Payments and invoices are read defensively — those tables arrive with the
 * checkout work and may not exist yet, so a missing table returns an empty
 * list rather than 500-ing the whole drawer.
 */
export async function memberDetail(env, user, url) {
  if (!user || !user.admin) return json({ error: 'forbidden' }, 403);
  const id = String(url.searchParams.get('id') || '');
  if (!id) return json({ error: 'bad_id' }, 400);

  const m = await env.DB.prepare(
    `SELECT id, email, name, first_name, last_name, company, role, country, phone,
            newsletter, admin, artist, artist_name, email_verified, avatar,
            signup_source, created_at, last_login_at
       FROM users WHERE id = ?`
  ).bind(id).first();
  if (!m) return json({ error: 'not_found' }, 404);

  const soft = async (sql, ...binds) => {
    try { const r = await env.DB.prepare(sql).bind(...binds).all(); return r.results || []; }
    catch { return []; }   // table not created yet
  };

  const [downloads, favorites, payments, invoices, submissions, channels, identities] = await Promise.all([
    soft(`SELECT slug, ts FROM downloads WHERE user_id = ? ORDER BY ts DESC LIMIT 200`, id),
    soft(`SELECT slug, product FROM favorites WHERE user_id = ? LIMIT 300`, id),
    soft(`SELECT * FROM payments WHERE user_id = ? ORDER BY id DESC LIMIT 100`, id),
    soft(`SELECT * FROM invoices WHERE user_id = ? ORDER BY id DESC LIMIT 100`, id),
    soft(`SELECT id, title, status, published_slug, created_at FROM submissions
           WHERE user_id = ? ORDER BY id DESC LIMIT 100`, id),
    soft(`SELECT platform, value, status FROM channels WHERE user_id = ? LIMIT 60`, id),
    soft(`SELECT provider FROM identities WHERE user_id = ?`, id),
  ]);

  // activity is keyed by session, not user, so it is only joinable where a
  // session was seen while signed in — report what we have rather than imply
  // a completeness we cannot deliver
  const plays = await soft(
    `SELECT detail AS slug, COUNT(*) AS n FROM events
      WHERE type = 'play' AND session_id IN (SELECT session_id FROM sessions_seen WHERE user_id = ?)
      GROUP BY detail ORDER BY n DESC LIMIT 25`, id);

  return json({
    member: m,
    downloads, favorites, payments, invoices, submissions, channels, plays,
    providers: identities.map((r) => r.provider),
    totals: {
      downloads: downloads.length, favorites: favorites.length,
      payments: payments.length, invoices: invoices.length,
      submissions: submissions.length,
    },
  });
}

/**
 * POST /api/account/delete {confirm: 'delete'}: the signed-in person deletes their own account (2026-12-14).
 *
 * App Review 5.1.1(v): an app that makes accounts must let them be deleted from inside it. Audioctor for iPhone 1.5
 * makes Snowstar accounts at the first export, and its "Delete account" opens
 * apps/audioctor-connect.html?from=ios&do=delete, which calls this. A Snowstar account is one account for Mutra,
 * StreamDAW and Audioctor, so this deletes it everywhere: the same erasure as deleteMember (reset.js erasePerson):
 * sign-ins, keys and devices, gift takes; paid orders stay, without the person, for tax.
 *
 * Before anything goes, a Creem subscription that would renew is cancelled at Creem, or nothing is deleted: once the
 * rows lose the email nobody could tell which subscription to stop, and it would charge a deleted person. Refused, as
 * in deleteMember, for an admin and for an account with a rights record on Mutra (the law keeps those).
 */
export async function deleteSelf(req, env, user) {
  if (!user) return json({ error: 'not_signed_in', reason: 'Sign in first.' }, 401);
  const b = await req.json().catch(() => ({}));
  if (b.confirm !== 'delete') return json({ error: 'confirm_required' }, 400);
  if (user.admin) return json({ error: 'admin', reason: 'An admin account is not deleted from here.' }, 403);
  const id = user.id;
  const fp = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM submissions WHERE user_id = ?) AS subs,
            (SELECT COUNT(*) FROM rights_decls WHERE signer_user_id = ?) AS decls,
            (SELECT COUNT(*) FROM collaborators WHERE user_id = ?) AS credits`
  ).bind(id, id, id).first().catch(() => null);
  if (fp && (fp.subs || fp.decls || fp.credits)) return json({ error: 'has_rights_history',
    reason: 'This account holds music or signed rights on Mutra, which the law asks us to keep. Write to hello@snowstar.company and we close it with you.' }, 409);

  const email = String(user.email || '').toLowerCase();
  const stop = await stopRenewals(env, email, id);
  if (stop.failed.length) {
    await sendMail(env, { to: env.ALERT_TO, subject: 'Account delete held: a subscription did not cancel',
      text: `${email} asked to delete their account. Creem did not cancel ${stop.failed.join(', ')}, so nothing was deleted. `
        + 'Cancel it in Creem, then they can try again (or delete them from the dashboard).' }).catch(() => {});
    return json({ error: 'subscription', reason: 'Your subscription could not be stopped just now, so nothing was deleted. Try again in a few minutes.' }, 502);
  }

  const r = await erasePerson(env, { uid: id });
  const still = await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(id).first().catch(() => null);
  if (still) {
    await sendMail(env, { to: env.ALERT_TO, subject: 'Account delete failed', text: `${email} asked to delete their account; `
      + `the erase ran (${r.done.join(', ')}) but the account row is still there. Delete it from the dashboard.` }).catch(() => {});
    return json({ error: 'server_error', reason: 'Something went wrong on our end. We have been told and will finish it by hand.' }, 500);
  }
  try {
    await env.DB.prepare('INSERT INTO admin_log (actor_id, action, subject, detail, ts) VALUES (?, ?, ?, ?, ?)')
      .bind('self', 'account_delete', 'erased:' + id, [...stop.cancelled.map((s) => 'cancelled ' + s), ...r.done].join(', ').slice(0, 400), now()).run();
  } catch { /* the deletion happened either way */ }
  if (stop.cancelled.length) await sendMail(env, { to: env.ALERT_TO, subject: 'Account deleted: a subscription was cancelled',
    text: `A person deleted their Snowstar account; Creem subscription(s) ${stop.cancelled.join(', ')} cancelled at Creem (immediately, no refund made). `
      + 'The orders stay, without the person.' }).catch(() => {});
  return json({ ok: true, cancelled: stop.cancelled.length });
}

/** Stops every renewal on the person: Creem's (cancelled there, immediately: the plan goes with the account) and the
 *  HYP-era token tables (empty since 2026-11-11, ended here so no token is ever charged again). Test rows (another
 *  Creem environment than this Worker's) are only marked. */
async function stopRenewals(env, email, uid) {
  const cancelled = [], failed = [], t = now();
  for (const table of ['audioctor_subs', 'streamdaw_subs']) {
    let rows = [];
    try {
      rows = (await env.DB.prepare(`SELECT sub_id, env, status, cancel_at FROM ${table}
        WHERE (lower(email) = ? OR user_id = ?) AND status IN ('active', 'trialing', 'past_due', 'paused')`).bind(email || '#none', uid).all()).results || [];
    } catch { continue; }   // table not created yet
    for (const s of rows) {
      if (s.env === C.tag(env) && !s.cancel_at) {
        try { await C.api(env, 'POST', `/v1/subscriptions/${encodeURIComponent(s.sub_id)}/cancel`, { mode: 'immediate' }); cancelled.push(s.sub_id); }
        catch (e) { failed.push(s.sub_id); console.error('account delete: creem cancel', s.sub_id, String(e && e.message || e)); continue; }
      }
      await env.DB.prepare(`UPDATE ${table} SET status = 'canceled', cancel_at = COALESCE(cancel_at, ?), updated_at = ? WHERE sub_id = ?`)
        .bind(t, t, s.sub_id).run();
    }
  }
  if (!failed.length) for (const table of ['audioctor_subscriptions', 'streamdaw_subscriptions']) {
    try {
      await env.DB.prepare(`UPDATE ${table} SET status = 'ended', next_charge_at = NULL, token = NULL, ended_at = COALESCE(ended_at, ?), updated_at = ?
        WHERE (lower(email) = ? OR user_id = ?) AND status IN ('active', 'past_due', 'cancelled')`).bind(t, t, email || '#none', uid).run();
    } catch { /* table not created yet */ }
  }
  return { cancelled, failed };
}
