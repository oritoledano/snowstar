/* A phone's first usage ping mails the owner once (audioctor-usage.js, 2026-12-31).  Run: node worker/test/audioctor-new-phone.test.mjs */
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const W = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const db = new DatabaseSync(':memory:');
db.exec(readFileSync(W + '/schema-audioctor-usage.sql', 'utf8'));
db.exec('CREATE TABLE IF NOT EXISTS attempts (   bucket   TEXT PRIMARY KEY,   count    INTEGER NOT NULL,   reset_at INTEGER NOT NULL );');
const stmt = (sql, binds = []) => ({
  bind: (...b) => stmt(sql, b),
  first: async () => db.prepare(sql).get(...binds) ?? null,
  all: async () => ({ results: db.prepare(sql).all(...binds) }),
  run: async () => { db.prepare(sql).run(...binds); return { success: true }; },
  _run: () => db.prepare(sql).run(...binds),
});
const DB = { prepare: (sql) => stmt(sql), batch: async (ss) => ss.map((s) => s._run()) };
const mails = []; let failMail = false;
globalThis.fetch = async (url, init) => {
  if (String(url).includes('resend')) { if (failMail) throw new Error('down'); mails.push(JSON.parse(init.body)); return new Response('{"id":"x"}', { status: 200 }); }
  throw new Error('unexpected fetch ' + url);
};
const env = { DB, RESEND_KEY: 'test', ALERT_TO: 'owner@example.test', MAIL_FROM: 'T <t@example.test>' };
const { audioctorUsage, newPhoneMail } = await import(W + '/src/audioctor/audioctor-usage.js');
const hex = (n) => n.toString(16).padStart(32, '0');
const today = new Date().toISOString().slice(0, 10);
const ping = async (app, n, extra = {}, ctx) => {
  const req = new Request('https://x/api/audioctor/usage', { method: 'POST', headers: { 'cf-connecting-ip': '203.0.113.' + n },
    body: JSON.stringify({ v: 1, app, install: hex(n), version: '1.7', os: '18.1', arch: 'arm64', plan: 'free', lang: 'he',
      days: [{ day: today, sessions: 1, minutes: 2, opened: 1, openedSec: 20, exported: 0, exportedSec: 0, tools: { cure: 1 } }], ...extra }) });
  Object.defineProperty(req, 'cf', { value: { country: 'IL' } });
  const r = await audioctorUsage(req, env, ctx);
  return r.status;
};
// 1. a new iPhone: one mail, to the owner, saying what the ping said
assert.equal(await ping('ios', 1), 200);
assert.equal(mails.length, 1, 'a new iPhone mails once');
assert.deepEqual(mails[0].to, ['owner@example.test']);
assert.match(mails[0].subject, /New iPhone: IL/);
assert.match(mails[0].text, /Version: 1\.7/); assert.match(mails[0].text, /Language: he/); assert.match(mails[0].text, /iPhones seen so far: 1/);
assert.ok(!/203\.0\.113/.test(mails[0].text) && !mails[0].text.includes(hex(1)), 'no address and no install id in the mail');
// 2. the same iPhone again: no second mail
assert.equal(await ping('ios', 1), 200); assert.equal(mails.length, 1, 'the same phone never mails twice');
// 3. a second iPhone: counted 2
await ping('ios', 2); assert.equal(mails.length, 2); assert.match(mails[1].text, /iPhones seen so far: 2/);
// 4. Android mails, a Mac and Windows do not
await ping('android', 3); assert.equal(mails.length, 3); assert.match(mails[2].subject, /New Android/); assert.match(mails[2].text, /Androids seen so far: 1/);
await ping('mac', 4); await ping('win', 5); await ping('mac-store', 6); assert.equal(mails.length, 3, 'computers do not mail');
// 5. a mail that fails does not fail the ping, and the counts are kept
failMail = true; assert.equal(await ping('ios', 7), 200); failMail = false;
assert.equal(db.prepare('SELECT COUNT(*) n FROM audioctor_usage_installs WHERE app = ?').get('ios').n, 3);
assert.equal(db.prepare('SELECT COUNT(*) n FROM audioctor_usage_days').get().n, 7);
// 6. with a context the mail goes after the reply
const waited = []; await ping('ios', 8, {}, { waitUntil: (p) => waited.push(p) });
assert.equal(waited.length, 1); await Promise.all(waited); assert.equal(mails.length, 4);
// 7. a bad body mails nothing
const bad = await audioctorUsage(new Request('https://x', { method: 'POST', body: '{"v":1,"app":"ios","install":"zz"}' }), env);
assert.equal(bad.status, 400); assert.equal(mails.length, 4);
// 8. no country
assert.match(newPhoneMail({ app: 'ios' }, 1).subject, /country unknown/);
console.log('ok', mails.length, 'mails\n---\n' + mails[0].subject + '\n' + mails[0].text);
