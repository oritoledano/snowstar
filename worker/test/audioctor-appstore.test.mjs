/* A free week, a gift and a payment are told apart (audioctor-appstore.js, 2027-01-02).  Run: node worker/test/audioctor-appstore.test.mjs */
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const W = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const db = new DatabaseSync(':memory:');
db.exec(readFileSync(W + '/schema-audioctor-installs.sql', 'utf8'));
const DB = { prepare: (sql) => ({ all: async () => ({ results: db.prepare(sql).all() }) }) };
const { appstoreAdmin } = await import(W + '/src/audioctor/audioctor-appstore.js');

let n = 0;
/** One subscription and the notifications it got, oldest first: {price, offer, rp, type} */
const sub = (id, { status = 'active', renew = 1, env = 'Production' }, events, broken = false) => {
  const last = events[events.length - 1];
  db.prepare(`INSERT INTO appstore_subs (original_transaction_id, environment, product_id, first_purchase, purchase_date, expires_date, price, currency,
    storefront, auto_renew, status, updated_at) VALUES (?, ?, 'x.monthly', 1, 1, 9, ?, 'USD', 'USA', ?, ?, 1)`).run(id, env, last.price ?? null, renew, status);
  for (const e of events) {
    const payload = JSON.stringify({ tx: { price: e.price, offerType: e.offer }, renew: e.rp === undefined ? null : { renewalPrice: e.rp, currency: 'USD' } });
    db.prepare(`INSERT INTO appstore_events (uuid, received_at, signed_date, type, environment, original_transaction_id, payload) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run('u' + ++n, n, n, e.type || 'SUBSCRIBED', env, id, broken ? payload.slice(0, 20) : payload);
  }
};
const WEEK = { price: 0, offer: 1, rp: 12990 };
sub('week', {}, [WEEK]);
sub('week-off', { renew: 0 }, [WEEK, { price: 0, offer: 1 }]);                       // renewal turned off: its word has no coming price
sub('paid', {}, [WEEK, { price: 12990, rp: 12990, type: 'DID_RENEW' }]);
sub('left', { status: 'expired', renew: 0 }, [WEEK, { price: 0, offer: 1, type: 'EXPIRED' }]);
sub('refunded', { status: 'revoked' }, [WEEK, { price: 12990, type: 'DID_RENEW' }, { price: 12990, type: 'REFUND' }]);
sub('card', { status: 'billing_retry' }, [WEEK, { price: 0, offer: 1, type: 'DID_FAIL_TO_RENEW' }]);
sub('gift', {}, [{ price: 0, offer: 3, rp: 59990 }]);
sub('direct', {}, [{ price: 59990, rp: 59990 }]);
sub('silent', {}, [{}]);
sub('broken', {}, [{ price: 12990 }], true);                                          // a payload cut short must not take the page down
sub('sand', { env: 'Sandbox' }, [{ price: 12990 }]);

const a = await appstoreAdmin({ DB }), by = Object.fromEntries(a.subs.map((s) => [s.original_transaction_id, s]));
const states = Object.fromEntries(Object.entries(by).map(([k, s]) => [k, s.state]));
assert.deepEqual(states, { week: 'week', 'week-off': 'week', paid: 'paying', left: 'ended', refunded: 'ended', card: 'retry', gift: 'given',
  direct: 'paying', silent: 'unknown', broken: 'paying', sand: 'paying' });
assert.deepEqual(by.week.next, { price: 12990, currency: 'USD' });
assert.equal(by['week-off'].next, null, 'renewal off: no coming charge, though an older word had one');
assert.equal(by.gift.next.price, 59990);
assert.deepEqual(a.live, { paying: 3, week: 2, given: 1, weekOver: 4, weekPaid: 1, total: 10 });
assert.equal(a.sandbox, 1);

db.exec('DELETE FROM appstore_events; DELETE FROM appstore_subs');
assert.deepEqual((await appstoreAdmin({ DB })).live, { paying: 0, week: 0, given: 0, weekOver: 0, weekPaid: 0, total: 0 });
console.log('ok: a free week, a gift, a failed charge and a payment are told apart');
